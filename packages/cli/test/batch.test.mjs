import assert from "node:assert/strict"
import test from "node:test"
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { body, environment, imageBatch, json, png, runCli, serve, temporaryHome } from "../../../test/support.mjs"

async function fixture(t) {
  const home = await temporaryHome(t)
  const input = join(home, "photos")
  const output = join(home, "results")
  await mkdir(input)
  for (const name of ["b.png", "a.png", ".hidden.png", "info.txt"]) await writeFile(join(input, name), png)
  const state = { uploads: 0, requests: [], paid: [], downloadFails: false, pending: false, unknown: false, ready: true }
  const url = await serve(t, async (req, res) => {
    state.requests.push(req.url)
    const image = { id: "fixture", status: "completed", url: url + "/download" }
    if (req.url === "/images/generate" && req.method === "GET") return json(res, {
      workspace_id: "one", generation_access: { image: state.ready ? "ready" : "PAID_PLAN_REQUIRED" }, scopes: ["media:read","media:write","image:generate"],
    })
    if (req.url === "/uploads") {
      state.uploads++
      await body(req)
      return json(res, { url: "https://example.test/workspace/" + state.uploads })
    }
    if (req.url === "/images/quote") {
      const params = JSON.parse(await body(req))
      return json(res, { kind: "edit", credits_required: 10, can_generate: params.max_credits >= 10, blocked_by: "MAX_CREDITS_EXCEEDED" })
    }
    if (req.url === "/images/generate") {
      state.paid.push(JSON.parse(await body(req)))
      if (state.unknown) return res.destroy()
      return json(res, imageBatch([state.pending ? { ...image, status: "generating", url: null } : image]))
    }
    if (req.url === "/media/fixture") return json(res, { media: image })
    if (req.url === "/download" && !state.downloadFails) return res.end(png)
    json(res, { error: "Unavailable" }, 503)
  })
  const run = (...args) => runCli(["batch", input, "White background", "--output", output, "--model", "fixture", "--budget", "24", "--json", ...args], environment(home, url))
  return { state, run, input, output }
}

test("a local plan, one review and an approved folder use a single capped call per photo", async t => {
  const { state, run, input, output } = await fixture(t)
  const plan = JSON.parse((await run()).stdout)
  assert.deepEqual(plan.files, ["a.png", "b.png"])
  assert.equal(plan.max_credits, 12)
  assert.deepEqual(state.requests, [])
  assert.equal((await run("--approve-rest")).code, 1)
  assert.equal(state.uploads, 0)
  const sample = await run("--sample")
  assert.equal(sample.code, 0, sample.stderr)
  assert.deepEqual(JSON.parse(sample.stdout).saved, [join(await realpath(output), "a.png")])
  assert.equal(state.uploads, 1)
  assert.equal((await run("--sample")).code, 0)
  assert.equal(state.paid.length, 1)
  const result = await run("--approve-rest")
  assert.equal(result.code, 0, result.stderr)
  assert.equal(JSON.parse(result.stdout).credits_used, 20)
  assert.deepEqual(await readFile(join(output, "b.png")), png)
  assert.equal((await run("--approve-rest")).code, 0)
  assert.deepEqual(state.paid.map(x => x.max_credits), [10, 10])
  await writeFile(join(input, "b.png"), Buffer.concat([png, png]))
  assert.equal((await run("--approve-rest")).code, 1)
  assert.equal(state.paid.length, 2)
})

test("missing access and declined quotes stop the batch before generation", async t => {
  const { state, run } = await fixture(t)
  state.ready = false
  assert.equal((await run("--sample", "--max-credits", "8")).code, 1)
  assert.equal(state.uploads, 0)
  state.ready = true
  const refused = await run("--sample", "--max-credits", "8")
  assert.match(refused.stderr, /MAX_CREDITS_EXCEEDED/)
  assert.equal(state.paid.length, 0)
})

for (const condition of ["downloadFails", "pending", "unknown"]) {
  test("resume after " + condition + " never resubmits the sample", async t => {
    const { state, run } = await fixture(t)
    state[condition] = true
    assert.equal((await run("--sample")).code, 1)
    assert.equal((await run("--approve-rest")).code, 1)
    state[condition] = false
    const recovered = await run("--sample")
    if (condition === "unknown") assert.match(recovered.stderr, /Unresolved attempt/)
    else assert.equal(recovered.code, 0, recovered.stderr)
    assert.equal(state.paid.length, 1)
  })
}
