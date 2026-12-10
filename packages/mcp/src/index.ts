#!/usr/bin/env node
/**
 * AIMS MCP server (stdio).
 *
 * This binary speaks MCP over stdin/stdout and forwards every request to the
 * hosted server at https://app.ai-media-studio.com/mcp, which defines the
 * tools, their descriptions and the current models. Use --help / --list-tools
 * for non-interactive discovery; do not run it as an interactive CLI.
 *
 *   claude mcp add aims -e AIMS_API_KEY=aims_xxx -- npx -y @ai-media-studio/mcp
 */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { HostedBridge, PACKAGE_VERSION, createBridgeServer } from "./bridge.js"

const HELP = `aims-mcp — AI Media Studio MCP server (stdio)

This process speaks the Model Context Protocol on stdin/stdout and forwards
to the hosted server (https://app.ai-media-studio.com/mcp), which defines the
tools and the current models. Do not run it interactively unless you are an
MCP client.

Options:
  --help, -h       Show this help and exit
  --version, -v    Print version and exit
  --list-tools     Print the hosted server's tool names and descriptions as
                   JSON and exit (needs an API key and network)

Environment:
  AIMS_API_KEY     API key (or ~/.aims/config.json from \`aims login --key\`)
  AIMS_BASE_URL    API base URL (default https://app.ai-media-studio.com/api/v1;
                   AIMS_API_BASE_URL is accepted as an alias)

Examples:
  claude mcp add aims -e AIMS_API_KEY=aims_xxx -- npx -y @ai-media-studio/mcp
  AIMS_API_KEY=aims_xxx aims-mcp --list-tools
  AIMS_API_KEY=aims_xxx aims-mcp
`

function printHelp(): void {
  process.stdout.write(HELP)
}

function printVersion(): void {
  process.stdout.write(`${PACKAGE_VERSION}\n`)
}

/** List the hosted server's tools, the same ones an MCP client sees. */
async function printTools(): Promise<void> {
  const bridge = new HostedBridge()
  try {
    const tools = await bridge.listTools()
    const catalog = tools.map(({ name, description }) => ({ name, description }))
    process.stdout.write(JSON.stringify({ name: "aims", version: PACKAGE_VERSION, server: bridge.url.href, tools: catalog }, null, 2) + "\n")
  } finally {
    await bridge.close()
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  if (args.includes("--help") || args.includes("-h")) {
    printHelp()
    return
  }
  if (args.includes("--version") || args.includes("-v")) {
    printVersion()
    return
  }
  if (args.includes("--list-tools")) {
    await printTools()
    return
  }
  if (args.length > 0) {
    process.stderr.write(
      `Unknown argument: ${args[0]}\n  aims-mcp --help\n  aims-mcp --list-tools\n`,
    )
    process.exit(2)
  }

  const bridge = new HostedBridge()
  const server = await createBridgeServer(bridge)
  server.onclose = () => void bridge.close()
  await server.connect(new StdioServerTransport())
  process.stderr.write(`aims-mcp ${PACKAGE_VERSION} ready (forwarding to ${bridge.url.href})\n`)
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${(err as Error)?.message ?? String(err)}\n`)
  process.exit(1)
})
