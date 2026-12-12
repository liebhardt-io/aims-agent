import assert from "node:assert/strict"
import test from "node:test"
import { readFile } from "node:fs/promises"

const read = async (path) => JSON.parse(await readFile(new URL(`../../../${path}`, import.meta.url), "utf8"))

test("every package and plugin manifest declares the same version", async () => {
  const { version } = await read("package.json")
  for (const path of ["packages/core/package.json", "packages/cli/package.json", "packages/mcp/package.json", ".claude-plugin/plugin.json", ".codex-plugin/plugin.json"]) {
    assert.equal((await read(path)).version, version, path)
  }
  assert.equal((await read(".claude-plugin/marketplace.json")).plugins[0].version, version)
})

test("all installers point at one remote service and one local skill pack", async () => {
  const server = await read("server.json")
  const claude = await read(".claude-plugin/plugin.json")
  const codex = await read(".codex-plugin/plugin.json")
  const marketplace = await read(".agents/plugins/marketplace.json")
  const mcp = await read(codex.mcpServers)
  assert.equal(codex.name, marketplace.plugins[0].name)
  assert.equal(codex.skills, claude.skills)
  assert.equal(mcp.mcpServers.aims.url, claude.mcpServers.aims.url)
  assert.equal(mcp.mcpServers.aims.url, server.remotes[0].url)
  assert.equal(mcp.mcpServers.aims.extensions["com.openai"].auth.client.mode, "dcr")
})
