// Done-check before a build's final message, in one call: node done-check.mjs [project dir]
// Prints one line per miss and exits 1, or one ok line and exits 0. Checks: a README exists, HANDOFF.md or the README says what was not verified,
// per-deployment settings (site URL, base path) in a framework config come from the environment, no placeholder images,
// no stand-in text, no empty slots, no local references to missing files, no README command missing from package.json.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, posix, relative } from 'node:path'

const SKIP_DIRS = new Set(['.git', '.claude', 'node_modules', 'dist', 'build', 'out', '.next', '.nuxt', '.astro', '.svelte-kit', '.vercel', 'coverage', 'bin', 'obj', 'target', 'vendor', '.venv', 'venv', '__pycache__'])
// HANDOFF and CHANGELOG name gaps in prose; lockfiles name packages, not assets.
const SKIP_FILES = /^(HANDOFF\.md|CHANGELOG\.md|package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/i
const TEXT = /\.(html?|astro|mdx?|[cm]?[jt]sx?|vue|svelte|css|scss|json|xaml|cs|py|ya?ml|toml)$/i
const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)$/i
const PLACEHOLDER = /\b(via\.placeholder\.com|placehold\.(co|it)|placekitten\.com|picsum\.photos|dummyimage\.com|fakeimg\.pl|loremflickr\.com)\b|[\w-]*placeholder[\w-]*\.(png|jpe?g|gif|webp|avif|svg)\b/i
// Stand-ins that read as unfinished in any project type. TODO/FIXME only in markup and docs, where a reader sees them.
const STAND_IN = /lorem ipsum|\bnot implemented\b|\byour[-_ ]?(name|email|username)[-_ ]?here\b/i
const MARKUP = /\.(html?|astro|mdx?|vue|svelte)$/i
const TODO = /\b(TODO|FIXME|TBD)\b/
const EMPTY_SLOT = /\bsrc=["']#?["']|\bhref=["']#["']/
// Local references to files: src/href attributes, CSS url(), markdown links.
const REF = /(?:\b(?:src|href)=["']|url\(\s*["']?|\]\()([^"')\s?#]+\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|pdf|md|woff2?))["')\s?#]/gi
// A frame meant for an image or media, rendered with nothing inside: reads as a missing picture. Built HTML only.
const EMPTY_FRAME = /<(\w+)[^>]*\bclass=["'][^"']*\b(img|image|thumb|thumbnail|cover|media|screenshot|preview)\b[^"']*["'][^>]*>\s*<\/\1>/gi
const OUTPUT_DIRS = ['dist', 'build', 'out', '_site', 'public_html']
const TESTS = /(^|\/)(tests?|__tests__|fixtures?|e2e)\/|\.(test|spec)\.[^/]+$/i
const CONFIG = /^((astro|vite|next|nuxt|svelte|docusaurus|remix)\.config|gatsby-config)\.[cm]?[jt]s$/
// shortcut: one line per setting; a value on the next line is not seen. Upgrade to a parser if a config splits it.
const SETTING = /\b(site|siteUrl|base|basePath|assetPrefix|publicPath)\b["']?\s*:\s*["'`]/
const FROM_ENV = /\benv\b|\.env\b|getenv|loadEnv/i

function* walk(dir) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (d.isDirectory()) { if (!SKIP_DIRS.has(d.name)) yield* walk(join(dir, d.name)) }
    else if (d.isFile() && !SKIP_FILES.test(d.name)) yield join(dir, d.name)
  }
}

/** Every miss in a project folder, one line each; empty when done. */
export const check = root => {
  const misses = []
  const top = readdirSync(root)
  const notes = top.filter(n => /^(handoff|readme)\.md$/i.test(n))
  if (!notes.some(n => /^(#{1,6}\s*|\*\*)?not (yet )?verified\b/im.test(readFileSync(join(root, n), 'utf8'))))
    misses.push('no "Not verified" section: add one to HANDOFF.md if the project has it, else to the README')
  if (!top.some(n => /^readme(\.|$)/i.test(n))) misses.push('README missing')
  const files = [...walk(root)].map(p => [p, relative(root, p).replaceAll('\\', '/')])
  const rels = new Set(files.map(([, r]) => r))
  // shortcut: a ref passes if any file ends with its last one or two segments, so a base path or
  // public/ folder needs no config. Upgrade to the framework's public dir and base if this lets a real miss through.
  const tails = new Set(files.flatMap(([, r]) => [r.split('/').slice(-2).join('/'), r.split('/').pop()]))
  const missing = (rel, ref) => {
    if (/^(https?:|\/\/|mailto:|data:)/i.test(ref) || /[{}$<>]/.test(ref)) return false
    const tail = ref.split('/').filter(s => s && s !== '.' && s !== '..').slice(-2).join('/')
    return !tails.has(tail) && !rels.has(posix.normalize(posix.join(posix.dirname(rel), decodeURI(ref))))
  }
  for (const [p, rel] of files) {
    const name = rel.split('/').pop()
    if (IMAGE.test(name) && /placeholder/i.test(name)) { misses.push(`placeholder image file: ${rel}`); continue }
    if (!TEXT.test(name) || statSync(p).size > 1_000_000) continue
    readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      const at = `${rel}:${i + 1}: ${line.trim().slice(0, 120)}`
      if (PLACEHOLDER.test(line)) misses.push(`placeholder image: ${at}`)
      if (TESTS.test(rel)) return
      if (STAND_IN.test(line) || (MARKUP.test(name) && TODO.test(line))) misses.push(`stand-in text, fill it or remove it: ${at}`)
      if (EMPTY_SLOT.test(line)) misses.push(`empty slot, show real content or remove it: ${at}`)
      for (const [, ref] of line.matchAll(REF)) if (missing(rel, ref)) misses.push(`missing file ${ref}: ${at}`)
      if (CONFIG.test(name) && SETTING.test(line) && !FROM_ENV.test(line)) misses.push(`hard-coded deployment setting, read it from the environment: ${at}`)
    })
  }
  for (const dir of OUTPUT_DIRS.filter(d => top.includes(d))) {
    const walkAll = function* (d) { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) yield* walkAll(p); else if (/\.html?$/i.test(e.name)) yield p } }
    for (const p of walkAll(join(root, dir))) {
      const html = readFileSync(p, 'utf8'), frames = [...html.matchAll(EMPTY_FRAME)]
      if (frames.length) misses.push(`empty image frame, show a real image or drop the frame: ${relative(root, p).replaceAll('\\', '/')}: ${frames[0][0].slice(0, 120)}`)
    }
  }
  const pkg = top.find(n => n === 'package.json'), readme = top.find(n => /^readme\.md$/i.test(n))
  if (pkg && readme) {
    const scripts = JSON.parse(readFileSync(join(root, pkg), 'utf8')).scripts ?? {}
    for (const [, s] of readFileSync(join(root, readme), 'utf8').matchAll(/\b(?:npm|pnpm|yarn) run ([\w:.-]+)/g))
      if (!(s in scripts)) misses.push(`README runs a script package.json does not have: npm run ${s}`)
  }
  return [...new Set(misses)]
}

if (process.argv[1]?.endsWith('done-check.mjs')) {
  const misses = check(process.argv[2] || process.cwd())
  if (!misses.length) console.log('done-check: ok (README, Not verified section, deployment settings, placeholder images, stand-ins, references, README scripts)')
  else {
    for (const m of misses.slice(0, 20)) console.log(`done-check: FAIL ${m}`)
    if (misses.length > 20) console.log(`done-check: and ${misses.length - 20} more`)
    process.exitCode = 1
  }
}
