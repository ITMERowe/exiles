// node --test "plugins/auto-route/hooks/*.test.mjs"
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { check } from './done-check.mjs'

const project = files => {
  const dir = mkdtempSync(join(tmpdir(), 'done-check-'))
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true })
    writeFileSync(join(dir, p), text)
  }
  return dir
}

test('a finished project passes the done-check', () => {
  const dir = project({
    'HANDOFF.md': 'Not verified: no placeholder.png left.',
    'astro.config.mjs': "export default { site: process.env.SITE_URL, base: import.meta.env.BASE_PATH ?? '/' }",
    'src/index.astro': '<img src="/me.png"><a href="docs/guide.md">guide</a>',
    'public/me.png': '',
    'src/docs/guide.md': '# Guide',
    'package.json': '{"scripts":{"build":"astro build"}}',
    'README.md': '# Site\n\nRun `npm run build`.',
    'tests/fixture.html': '<p>lorem ipsum</p><img src="">',
    'node_modules/x/placeholder.png': '',
  })
  assert.deepEqual(check(dir), [])
  rmSync(dir, { recursive: true })
})

test('each miss is named with its file and line', () => {
  const dir = project({
    'astro.config.mjs': "export default {\n  site: 'https://me.github.io',\n  base: '/portfolio',\n}",
    'src/index.astro': '<img src="https://via.placeholder.com/300">',
    'public/img/card-placeholder.png': '',
  })
  assert.deepEqual(check(dir).sort(), [
    'README missing',
    "hard-coded deployment setting, read it from the environment: astro.config.mjs:2: site: 'https://me.github.io',",
    "hard-coded deployment setting, read it from the environment: astro.config.mjs:3: base: '/portfolio',",
    'no "Not verified" section: add one to HANDOFF.md if the project has it, else to the README',
    'placeholder image file: public/img/card-placeholder.png',
    'placeholder image: src/index.astro:1: <img src="https://via.placeholder.com/300">',
  ])
  rmSync(dir, { recursive: true })
})

test('stand-ins, empty slots, missing files and README scripts are named, in any project type', () => {
  const dir = project({
    'HANDOFF.md': '## Not verified',
    'README.md': 'Run `npm run deploy`. See ![shot](docs/shot.png).',
    'package.json': '{"scripts":{"build":"tsc"}}',
    'src/page.html': '<p>Lorem ipsum dolor</p>\n<img src="">\n<a href="#">More</a>\n<!-- TODO: real bio -->\n<img src="/img/gone.png">',
    'src/api.py': 'def handler():\n    raise NotImplementedError("not implemented")\n# TODO: code comments are fine',
    'src/cli.ts': 'const contact = "your-name-here"',
  })
  assert.deepEqual(check(dir).sort(), [
    'README runs a script package.json does not have: npm run deploy',
    'empty slot, show real content or remove it: src/page.html:2: <img src="">',
    'empty slot, show real content or remove it: src/page.html:3: <a href="#">More</a>',
    'missing file /img/gone.png: src/page.html:5: <img src="/img/gone.png">',
    'missing file docs/shot.png: README.md:1: Run `npm run deploy`. See ![shot](docs/shot.png).',
    'stand-in text, fill it or remove it: src/api.py:2: raise NotImplementedError("not implemented")',
    'stand-in text, fill it or remove it: src/cli.ts:1: const contact = "your-name-here"',
    'stand-in text, fill it or remove it: src/page.html:1: <p>Lorem ipsum dolor</p>',
    'stand-in text, fill it or remove it: src/page.html:4: <!-- TODO: real bio -->',
  ])
  rmSync(dir, { recursive: true })
})

test('an empty image frame in the built HTML is named', () => {
  const dir = project({ 'README.md': '## Not verified', 'dist/p/index.html': '<a class="card-img" href="/x/" tabindex="-1">  </a><a class="card-img"><img src="a.png"></a>' })
  assert.deepEqual(check(dir), ['empty image frame, show a real image or drop the frame: dist/p/index.html: <a class="card-img" href="/x/" tabindex="-1">  </a>'])
  rmSync(dir, { recursive: true })
})

test('the script exits 1 with the decisive lines on a miss and 0 when done, in one call', () => {
  const script = join(import.meta.dirname, 'done-check.mjs')
  const bad = project({ 'README.md': '# x' })
  const r = spawnSync(process.execPath, [script, bad], { encoding: 'utf8' })
  assert.equal(r.status, 1)
  assert.equal(r.stdout.trim(), 'done-check: FAIL no "Not verified" section: add one to HANDOFF.md if the project has it, else to the README')
  const good = project({ 'readme.md': '# x\n\n## Not verified\n\nDeploy.' })
  const ok = spawnSync(process.execPath, [script], { encoding: 'utf8', cwd: good })
  assert.equal(ok.status, 0)
  assert.match(ok.stdout, /^done-check: ok/)
  rmSync(bad, { recursive: true })
  rmSync(good, { recursive: true })
})
