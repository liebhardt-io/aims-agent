import { createHash } from "node:crypto"
import { mkdir, readFile, readdir, realpath, writeFile, link, rm, lstat } from "node:fs/promises"
import { join } from "node:path"
import { readImageFile, resolveMaxCredits, type AimsClient } from "@ai-media-studio/core"
import { downloadTo } from "./output.js"

type BatchOptions = {
  output: string
  model: string
  resolution?: string
  budget: number
  maxCredits?: number
  sample?: boolean
  approveRest?: boolean
}

async function digest(blob: Blob) {
  return createHash("sha256").update(new Uint8Array(await blob.arrayBuffer())).digest("hex")
}

async function exists(path: string) {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return false
    throw error
  }
}

// Exclusive creation is the claim. A crash before receiving an ID must leave
// an unresolved attempt, even if a second process starts in this folder.
async function record(path: string, value: string) {
  await writeFile(path, value, { flag: "wx", mode: 0o600 })
}

async function readReceipt(path: string) {
  const value: unknown = JSON.parse(await readFile(path, "utf8"))
  if (!value || typeof value !== "object" || !("id" in value) || typeof value.id !== "string" ||
      !("credits" in value) || typeof value.credits !== "number" || value.credits <= 0) {
    throw new Error("Cannot verify the saved edit. Check the workspace before continuing.")
  }
  return { id: value.id, credits: value.credits }
}

export async function batchEdit(directory: string, prompt: string, opts: BatchOptions, connect: () => AimsClient) {
  if (opts.sample && opts.approveRest) throw new Error("Choose either --sample or --approve-rest.")
  if (!prompt.trim() || !opts.model.trim()) throw new Error("Set a non-empty instruction and model.")
  const source = await realpath(directory)
  const files = (await readdir(source, { withFileTypes: true }))
    .filter(entry => entry.isFile() && !entry.name.startsWith(".") && /\.(?:png|jpe?g|webp|gif|avif|heic|bmp)$/i.test(entry.name))
    .map(entry => entry.name).sort()
  if (!files.length) throw new Error("No supported images in the selected folder.")
  // Each image has its own fixed allowance, even if another run is interrupted.
  const cap = Math.floor(Math.min(opts.budget / files.length, opts.maxCredits ?? Infinity, resolveMaxCredits() ?? Infinity))
  if (cap < 1) throw new Error("The budget allows less than one credit per photo.")
  const items = []
  for (const name of files) {
    const { file } = await readImageFile(join(source, name))
    items.push({ name, hash: await digest(file) })
  }
  const names = files.map(name => name.replace(/\.png$/i, "").toLowerCase())
  if (new Set(names).size !== files.length) throw new Error("Rename conflicting output filenames before editing.")
  const plan = { files, model: opts.model, resolution: opts.resolution, max_credits: cap, budget: opts.budget }
  if (!opts.sample && !opts.approveRest) return { ...plan, stage: "plan", saved: [], credits_used: 0 }

  const client = connect()
  const account = await client.account()
  const identity = createHash("sha256").update(JSON.stringify([account.workspace_id, source, items, prompt, plan])).digest("hex")
  if (opts.approveRest && !await exists(opts.output)) throw new Error("Run --sample first and review it.")
  if (opts.sample) await mkdir(opts.output, { recursive: true, mode: 0o700 })
  const output = await realpath(opts.output)
  if (source === output) throw new Error("Choose an output folder separate from the originals.")
  const state = join(output, ".aims")
  if (await exists(state) && !(await lstat(state)).isDirectory()) throw new Error("Invalid batch state folder.")
  const manifest = join(state, "job")
  if (opts.sample && !await exists(state)) {
    if ((await readdir(output)).length) throw new Error("Start with an empty output folder.")
    await mkdir(state, { mode: 0o700 })
    await record(manifest, identity)
  }
  if (!await exists(manifest) || await readFile(manifest, "utf8") !== identity) {
    throw new Error("No matching sample. Check the workspace, files, prompt, output folder and limits.")
  }

  const saved: string[] = []
  let credits = 0
  for (const [index, item] of items.entries()) {
    if (index && opts.sample) break
    const base = join(state, String(index))
    const path = join(output, item.name.replace(/\.png$/i, "") + ".png")
    const receipt = base + ".json"
    const done = base + ".saved"
    if (index === 0 && opts.approveRest && (!await exists(done) || !await exists(path))) {
      throw new Error("Finish and review the sample before --approve-rest.")
    }
    let url: string | null
    if (await exists(receipt)) {
      const prior = await readReceipt(receipt)
      credits += prior.credits
      if (await exists(done) && await exists(path)) {
        saved.push(path)
        continue
      }
      const { media } = await client.getMedia(prior.id)
      if (media.status !== "completed" || !media.url) {
        throw new Error(`Edit ${prior.id} is ${media.status}. Check its status before continuing.`)
      }
      url = media.url
    } else {
      if (await exists(base + ".started")) {
        throw new Error(`Unresolved attempt for ${item.name}. Check the workspace. No edit was resubmitted.`)
      }
      if (await exists(path)) throw new Error(`Refusing to overwrite ${path}`)
      if (account.generation_access?.image !== "ready" || !account.scopes.includes("media:write") || !account.scopes.includes("media:read")) {
        throw new Error("Check aims whoami for image access and both media scopes before uploading.")
      }
      const { file } = await readImageFile(join(source, item.name))
      if (await digest(file) !== item.hash) throw new Error(`Source changed: ${item.name}`)
      const upload = await client.uploadImage(file, item.name)
      if (!upload.url) throw new Error("Upload did not return a reference URL.")
      const params = { prompt, model: opts.model, image_urls: [upload.url], n: 1, resolution: opts.resolution, max_credits: cap }
      const quote = await client.quoteImage(params)
      if (quote.kind !== "edit" || quote.can_generate !== true || !Number.isSafeInteger(quote.credits_required) ||
          quote.credits_required <= 0 || quote.credits_required > cap) {
        throw new Error(`Stopped before editing ${item.name}: ${quote.blocked_by ?? "invalid edit quote"}. Required credits: ${quote.credits_required}.`)
      }
      await record(base + ".started", item.hash)
      const result = await client.generateImage({ ...params, max_credits: quote.credits_required })
      const image = result.images[0]
      if (!image?.id || image.status === "failed") throw new Error(`Edit failed for ${item.name}. Check the workspace before retrying.`)
      // An accepted pending request can report zero used so far. Reserve its
      // quoted cost locally until the media lookup confirms completion.
      const cost = image.status === "generating" ? quote.credits_required : result.credits_used
      await record(receipt, JSON.stringify({ id: image.id, credits: cost }))
      if (image.status !== "completed" || !image.url) throw new Error(`Edit ${image.id} is pending. Repeat this command to check it.`)
      credits += result.credits_used
      url = image.url
    }
    const partial = base + "." + process.pid + ".png"
    try {
      await downloadTo(url, partial)
      if (!await exists(done)) await record(done, "saved")
      await link(partial, path)
    } finally {
      await rm(partial, { force: true })
    }
    saved.push(path)
  }
  return { ...plan, stage: opts.sample ? "review" : "complete", saved, credits_used: credits }
}
