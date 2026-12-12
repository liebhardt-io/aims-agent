import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

// Archive only the manifests, declared skills, and public documentation.
// Avoid copying a local checkout, its dependencies, or untracked credentials.
const root = fileURLToPath(new URL("../", import.meta.url))
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const skills = readdirSync(join(root, "skills"), { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name.startsWith("aims-"))
  .map(entry => "skills/" + entry.name + "/SKILL.md")
const shared = [".codex-plugin/plugin.json", ".mcp.json", "LICENSE", ...skills]
const marketplace = [...shared, ".agents/plugins/marketplace.json", ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json", ".claude-plugin/icon.png", "README.md",
  "packages/cli/README.md", "packages/mcp/README.md", "reference/api.md", "reference/models.md",
  "reference/prompting.md", "reference/authentication.md", "AGENTS.md"]
const dist = join(root, "dist")
mkdirSync(dist, { recursive: true })
const staging = mkdtempSync(join(dist, "plugins-"))
try {
  for (const [target, files] of [["codex", shared], ["marketplace", marketplace]]) {
    const name = "aims-" + target + "-" + version + ".zip"
    execFileSync("zip", ["-q", "-X", join(staging, name), ...files], { cwd: root })
    renameSync(join(staging, name), join(dist, name))
    console.log("dist/" + name)
  }
} finally {
  rmSync(staging, { recursive: true, force: true })
}
