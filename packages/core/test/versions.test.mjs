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

test("the Claude directory plugin only reviews supplied asset inventories", async () => {
  const { readdir, lstat } = await import("node:fs/promises")
  const dir = new URL("../../../plugins/ai-media-studio/", import.meta.url)
  const plugin = await read("plugins/ai-media-studio/.claude-plugin/plugin.json")
  assert.equal(plugin.name, "ai-media-studio")
  assert.equal(plugin.skills, "./skills/")
  for (const field of ["mcpServers", "hooks", "commands", "agents", "lspServers"]) {
    assert.equal(field in plugin, false, field)
  }

  const workflows = ["catalog-coverage", "delivery-manifest", "reconcile-feedback"]
  const allowed = [".claude-plugin/plugin.json", ".claude-plugin/icon.png", "README.md",
    ...workflows.map(name => "skills/" + name + "/SKILL.md")]
  const files = []
  for (const path of await readdir(dir, { recursive: true })) {
    const stat = await lstat(new URL(path, dir))
    assert.ok(!stat.isSymbolicLink(), path)
    if (stat.isFile()) files.push(path)
  }
  assert.deepEqual(files.sort(), allowed.sort())
  for (const path of files.filter(path => path.endsWith(".md"))) {
    const text = await readFile(new URL(path, dir), "utf8")
    assert.doesNotMatch(text, /generate_image|generate_video|edit_image|upload_image|quote_generation|app\.ai-media-studio\.com|aims (upload|edit|image|video|batch)\b/i, path)
    if (path.endsWith("SKILL.md")) assert.equal(text.match(/^name: (.*)$/m)?.[1], path.split("/")[1])
  }
})
