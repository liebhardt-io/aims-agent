import { createRequire } from "node:module"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { Server } from "@modelcontextprotocol/sdk/server/index.js"
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js"
import { assertSecureBaseUrl, missingApiKeyMessage, resolveApiKey, resolveBaseUrl, resolveMaxCredits } from "@ai-media-studio/core"

export const { version: PACKAGE_VERSION } = createRequire(import.meta.url)("../package.json") as { version: string }

/**
 * The tools, their descriptions and the server instructions live in the hosted
 * server (https://app.ai-media-studio.com/mcp, lib/mcp/server.ts in the app).
 * This stdio server forwards to it, so model changes reach every installed copy
 * on the next deploy instead of the next npm release.
 */

/** Generations can take ten minutes; the hosted route allows 600 s. */
const CALL_TIMEOUT_MS = 660_000
const PROGRESS_INTERVAL_MS = 15_000

const FALLBACK_INSTRUCTIONS =
  "AI Media Studio (AIMS) generates images and videos. The hosted server could not be reached when this " +
  "session started, so its instructions are missing: call list_models before choosing a model, and never invent model ids."

/** https://host/api/v1 → https://host/mcp */
export function hostedMcpUrl(baseUrl: string): URL {
  const url = new URL(baseUrl)
  url.pathname = url.pathname.replace(/\/api\/v1\/?$/, "").replace(/\/$/, "") + "/mcp"
  url.search = ""
  return url
}

type Extra = {
  _meta?: { progressToken?: string | number }
  sendNotification: (notification: {
    method: "notifications/progress"
    params: { progressToken: string | number; progress: number; message?: string }
  }) => Promise<void>
}

/**
 * Report elapsed seconds while a call runs, so clients that reset their request
 * timeout on progress do not give up on a generation that is being paid for.
 */
async function withProgress<T>(extra: Extra, label: string, work: () => Promise<T>): Promise<T> {
  const token = extra._meta?.progressToken
  if (token === undefined) return work()
  const started = Date.now()
  const report = () => {
    const seconds = Math.round((Date.now() - started) / 1000)
    extra
      .sendNotification({ method: "notifications/progress", params: { progressToken: token, progress: seconds, message: `${label} (${seconds} s)` } })
      .catch(() => {})
  }
  report()
  const timer = setInterval(report, PROGRESS_INTERVAL_MS)
  try {
    return await work()
  } finally {
    clearInterval(timer)
  }
}

function errorResult(message: string): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify({ success: false, error: message }, null, 2) }], isError: true }
}

function describe(error: unknown, url: URL): string {
  const message = (error as Error)?.message ?? String(error)
  if (/\b401\b|unauthorized|invalid_token/i.test(message)) {
    return `AI Media Studio rejected the API key. Create a new one under Workspace Settings → API Keys, then run: aims login --key <aims_key>`
  }
  return `Could not reach the AI Media Studio MCP server at ${url}: ${message}`
}

export interface BridgeOptions {
  apiKey?: string
  baseUrl?: string
  fetch?: typeof fetch
}

export class HostedBridge {
  readonly url: URL
  private readonly apiKey: string | undefined
  private readonly fetchImpl: typeof fetch | undefined
  private client: Promise<Client> | null = null
  private tools: Tool[] | null = null

  constructor(options: BridgeOptions = {}) {
    this.apiKey = options.apiKey ?? resolveApiKey()
    const baseUrl = options.baseUrl ?? resolveBaseUrl()
    // The key goes in every request: refuse clear text, as AimsClient does.
    assertSecureBaseUrl(baseUrl)
    this.url = hostedMcpUrl(baseUrl)
    this.fetchImpl = options.fetch
  }

  /** Connects once; a failed attempt is retried on the next request. */
  connect(): Promise<Client> {
    if (!this.apiKey) {
      return Promise.reject(new Error(missingApiKeyMessage() + "\n  claude mcp add aims -e AIMS_API_KEY=aims_xxx -- npx -y @ai-media-studio/mcp"))
    }
    this.client ??= (async () => {
      const client = new Client({ name: "aims-mcp", version: PACKAGE_VERSION })
      const transport = new StreamableHTTPClientTransport(this.url, {
        requestInit: { headers: { Authorization: `Bearer ${this.apiKey}`, "User-Agent": `aims-mcp/${PACKAGE_VERSION}` } },
        ...(this.fetchImpl ? { fetch: this.fetchImpl } : {}),
      })
      await client.connect(transport)
      return client
    })().catch((error) => {
      this.client = null
      throw new Error(describe(error, this.url))
    })
    return this.client
  }

  async instructions(): Promise<string> {
    try {
      return (await this.connect()).getInstructions() ?? FALLBACK_INSTRUCTIONS
    } catch {
      return FALLBACK_INSTRUCTIONS
    }
  }

  async listTools(): Promise<Tool[]> {
    const client = await this.connect()
    this.tools = (await client.listTools()).tools
    return this.tools
  }

  async callTool(name: string, args: Record<string, unknown> = {}, extra?: Extra): Promise<CallToolResult> {
    let client: Client
    try {
      client = await this.connect()
      this.tools ??= (await client.listTools()).tools
    } catch (error) {
      return errorResult((error as Error).message)
    }
    const tool = this.tools.find((entry) => entry.name === name)
    if (!tool) return errorResult(`Unknown tool: ${name}. Call tools/list for the current tools.`)

    // AIMS_MAX_CREDITS caps every call that accepts a cap, unless the call sets its own.
    const cap = resolveMaxCredits()
    const forwarded = cap !== undefined && args.max_credits === undefined && tool.inputSchema.properties && "max_credits" in tool.inputSchema.properties
      ? { ...args, max_credits: cap }
      : args

    const run = () =>
      client.callTool({ name, arguments: forwarded }, undefined, { timeout: CALL_TIMEOUT_MS }) as Promise<CallToolResult>
    try {
      return extra ? await withProgress(extra, tool.title ?? name, run) : await run()
    } catch (error) {
      const message = (error as Error)?.message ?? String(error)
      if (/timed out|timeout/i.test(message)) {
        return errorResult(`No answer within ${CALL_TIMEOUT_MS / 1000} s. A generation may still complete and be charged: check get_media before generating again.`)
      }
      return errorResult(describe(error, this.url))
    }
  }

  async close(): Promise<void> {
    const client = await this.client?.catch(() => null)
    await client?.close()
  }
}

/** A stdio MCP server whose tools and instructions are the hosted server's. */
export async function createBridgeServer(bridge: HostedBridge): Promise<Server> {
  const server = new Server(
    { name: "aims", version: PACKAGE_VERSION },
    { capabilities: { tools: {} }, instructions: await bridge.instructions() },
  )
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: await bridge.listTools() }))
  server.setRequestHandler(CallToolRequestSchema, async (request, extra) =>
    bridge.callTool(request.params.name, request.params.arguments ?? {}, extra as unknown as Extra),
  )
  return server
}
