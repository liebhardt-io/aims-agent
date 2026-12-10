import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import test from "node:test"

// Model ids, prices and recommendations come from the live API (GET /models,
// MCP list_models), where AI Media Studio keeps them current. A model id
// written here goes stale on the next lineup change, as Nano Banana Pro and
// GPT Image 2.5 did in this repo's docs and skills.
const MODEL_ID = /\b(fal-ai|google|openai|kling|bytedance|xai|meta|blackforestlabs|minimax|black-forest-labs)\/[a-z0-9][\w.-]*/
const MODEL_NAME = /\b(Nano Banana|GPT Image|Kling|Seedance|Seedream|FLUX|Grok Imagine|Muse Image|MiniMax|Veo|Sora)\b/

test("docs, skills, CLI help and the MCP bridge name no models", () => {
  const root = new URL("../../../", import.meta.url)
  const files = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((file) => /\.(md|ts|mjs|json)$/.test(file) && file !== "pnpm-lock.yaml" && !file.endsWith("no-model-facts.test.mjs"))
  assert.ok(files.length > 20, `only ${files.length} files found`)
  const hits = []
  for (const file of files) {
    readFileSync(new URL(file, root), "utf8").split("\n").forEach((line, index) => {
      for (const pattern of [MODEL_ID, MODEL_NAME]) if (pattern.test(line)) hits.push(`${file}:${index + 1} ${line.trim()}`)
    })
  }
  assert.deepEqual(hits, [])
})
