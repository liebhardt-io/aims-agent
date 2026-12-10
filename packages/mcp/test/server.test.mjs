import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import test from "node:test"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { Server } from "@modelcontextprotocol/sdk/server/index.js"
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js"
import { body, environment, serve, temporaryHome } from "../../../test/support.mjs"

const INSTRUCTIONS = "Hosted instructions: call list_models first."
const TOOLS = [
  {
    name: "generate_image",
    title: "Generate image",
    description: "Hosted generate_image",
    inputSchema: { type: "object", properties: { prompt: { type: "string" }, max_credits: { type: "number" } }, required: ["prompt"] },
  },
  {
    name: "list_models",
    description: "Hosted list_models",
    inputSchema: { type: "object", properties: { type: { type: "string" } } },
  },
]

/**
 * A stand-in for https://app.ai-media-studio.com/mcp: a stateless Streamable
 * HTTP MCP server that records what reached it.
 */
async function hosted(t, { delayMs = 0 } = {}) {
  const seen = { paths: new Set(), authorization: new Set(), calls: [] }
  const baseUrl = await serve(t, async (request, response) => {
    seen.paths.add(request.url)
    seen.authorization.add(request.headers.authorization)
    if (request.headers.authorization !== "Bearer aims_local_test_key") {
      response.writeHead(401, { "Content-Type": "application/json" })
      response.end(JSON.stringify({ error: "invalid_token" }))
      return
    }
    const server = new Server({ name: "aims", version: "1.0.0" }, { capabilities: { tools: {} }, instructions: INSTRUCTIONS })
    server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }))
    server.setRequestHandler(CallToolRequestSchema, async (call) => {
      seen.calls.push({ name: call.params.name, arguments: call.params.arguments })
      if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs))
      const data = { success: true, tool: call.params.name, models: [{ id: "a/model", best_for: "Everything", default: true }] }
      return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data }
    })
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
    await server.connect(transport)
    const raw = await body(request)
    await transport.handleRequest(request, response, raw ? JSON.parse(raw) : undefined)
    response.on("close", () => void server.close())
  })
  return { baseUrl: `${baseUrl}/api/v1`, seen }
}

async function connect(t, home, baseUrl, extraEnv = {}) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env: { ...environment(home, baseUrl), ...extraEnv },
    stderr: "pipe",
  })
  const client = new Client({ name: "aims-test", version: "1" })
  t.after(() => client.close())
  await client.connect(transport)
  return client
}

function run(args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [new URL("../dist/index.js", import.meta.url).pathname, ...args], { env, stdio: ["ignore", "pipe", "pipe"], timeout: 10_000 })
    let stdout = ""
    let stderr = ""
    child.stdout.on("data", (chunk) => { stdout += chunk })
    child.stderr.on("data", (chunk) => { stderr += chunk })
    child.on("error", reject)
    child.on("close", (code) => resolve({ code, stdout, stderr }))
  })
}

test("tools, descriptions and instructions are the hosted server's, reached at /mcp with the saved key", async (t) => {
  const home = await temporaryHome(t)
  const { baseUrl, seen } = await hosted(t)
  const client = await connect(t, home, baseUrl)
  assert.equal(client.getInstructions(), INSTRUCTIONS)
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(({ name, description }) => ({ name, description })), TOOLS.map(({ name, description }) => ({ name, description })))
  const result = await client.callTool({ name: "list_models", arguments: { type: "image" } })
  assert.deepEqual(result.structuredContent.models, [{ id: "a/model", best_for: "Everything", default: true }])
  assert.deepEqual(seen.calls.at(-1), { name: "list_models", arguments: { type: "image" } })
  assert.deepEqual([...seen.paths], ["/mcp"])
  assert.deepEqual([...seen.authorization], ["Bearer aims_local_test_key"])
})

test("AIMS_MAX_CREDITS caps tools that take a cap, unless the call sets its own", async (t) => {
  const home = await temporaryHome(t)
  const { baseUrl, seen } = await hosted(t)
  const client = await connect(t, home, baseUrl, { AIMS_MAX_CREDITS: "40" })
  await client.callTool({ name: "generate_image", arguments: { prompt: "a" } })
  assert.deepEqual(seen.calls.at(-1).arguments, { prompt: "a", max_credits: 40 })
  await client.callTool({ name: "generate_image", arguments: { prompt: "b", max_credits: 10 } })
  assert.deepEqual(seen.calls.at(-1).arguments, { prompt: "b", max_credits: 10 })
  await client.callTool({ name: "list_models", arguments: {} })
  assert.deepEqual(seen.calls.at(-1).arguments, {})
})

test("long calls report progress to clients that ask for it", async (t) => {
  const home = await temporaryHome(t)
  const { baseUrl } = await hosted(t, { delayMs: 200 })
  const client = await connect(t, home, baseUrl)
  const progress = []
  const result = await client.callTool({ name: "generate_image", arguments: { prompt: "a" } }, undefined, { onprogress: (update) => progress.push(update) })
  assert.equal(result.structuredContent.success, true)
  assert.ok(progress.length >= 1)
  assert.match(progress[0].message, /Generate image/)
})

test("a rejected key and a missing key explain how to log in", async (t) => {
  const home = await temporaryHome(t)
  const { baseUrl } = await hosted(t)
  const rejected = await connect(t, home, baseUrl, { AIMS_API_KEY: "aims_revoked" })
  const result = await rejected.callTool({ name: "generate_image", arguments: { prompt: "a" } })
  assert.equal(result.isError, true)
  assert.match(result.content[0].text, /aims login --key/)

  const env = { ...environment(home, baseUrl) }
  delete env.AIMS_API_KEY
  const missing = await run(["--list-tools"], env)
  assert.notEqual(missing.code, 0)
  assert.match(missing.stderr, /aims login --key|AIMS_API_KEY/)
})

test("an http base URL off localhost is refused before the key is sent", async (t) => {
  const home = await temporaryHome(t)
  const { code, stdout, stderr } = await run(["--list-tools"], environment(home, "http://example.test/api/v1"))
  assert.notEqual(code, 0)
  assert.equal(stdout, "")
  assert.match(stderr, /must use https/)
})

test("--list-tools prints the hosted catalog", async (t) => {
  const home = await temporaryHome(t)
  const { baseUrl } = await hosted(t)
  const { code, stdout } = await run(["--list-tools"], environment(home, baseUrl))
  assert.equal(code, 0)
  const catalog = JSON.parse(stdout)
  assert.equal(catalog.server, `${new URL(baseUrl).origin}/mcp`)
  assert.deepEqual(catalog.tools.map((tool) => tool.name), ["generate_image", "list_models"])
})
