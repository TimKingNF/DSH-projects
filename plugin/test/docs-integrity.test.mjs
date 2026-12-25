import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '../..')

function markdownUnder(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      // Blog drafts use build-time routes (guide/, deep/) alongside real image paths; images get their own check below.
      if (path.endsWith(join('docs', 'site', 'blog', '_src'))) continue
      out.push(...markdownUnder(path))
    } else if (entry.endsWith('.md')) out.push(path)
  }
  return out
}

test('every relative link in the living Markdown points at a real file', () => {
  const readme = join(ROOT, 'README.md')
  assert.ok(existsSync(readme), 'the root README is the minimum repository entry point')
  const docs = join(ROOT, 'docs')
  const files = [readme, join(ROOT, 'README.en.md'), ...(existsSync(docs) ? markdownUnder(docs) : [])].filter(existsSync)
  const broken = []
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1].replace(/^<|>$/g, '')
      if (/^(?:[a-z]+:|\/\/|#)/i.test(target)) continue
      const pathPart = target.split('#')[0]
      if (!pathPart) continue
      const full = resolve(dirname(file), decodeURIComponent(pathPart))
      if (!existsSync(full)) broken.push(`${relative(ROOT, file)} -> ${target}`)
    }
  }
  assert.deepEqual(broken, [])
})

test('blog source images resolve to real files next to the blog output', () => {
  const dir = join(ROOT, 'docs', 'site', 'blog', '_src', 'content')
  assert.ok(existsSync(dir), 'the blog source directory exists')
  const files = readdirSync(dir).filter(name => name.endsWith('.md'))
  assert.ok(files.length > 0, 'the blog source contains drafts')
  const broken = []
  for (const name of files) {
    const text = readFileSync(join(dir, name), 'utf8')
    for (const match of text.matchAll(/!\[[^\]]*\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1]
      if (/^(?:[a-z]+:|\/\/)/i.test(target)) continue
      if (!existsSync(resolve(dir, decodeURIComponent(target)))) broken.push(`${name} -> ${target}`)
    }
  }
  assert.deepEqual(broken, [])
})

test('feature evidence names real test files and package files list real paths', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'plugin', 'package.json'), 'utf8'))
  const missing = (manifest.files || []).filter(entry => !/[?*{}[\]]/.test(entry) && !existsSync(join(ROOT, 'plugin', entry)))
  assert.deepEqual(missing, [], 'package.json files must not advertise paths that are not there')

  const features = join(ROOT, 'docs', 'FEATURES.md')
  if (!existsSync(features)) return
  const named = [...readFileSync(features, 'utf8').matchAll(/^.*(?:单测|依据).*$/gm)]
    .flatMap(line => [...line[0].matchAll(/`([a-z0-9][a-z0-9-]+)`/g)].map(m => m[1]))
  assert.ok(named.length > 10, 'FEATURES.md should still contain its evidence references')
  const absent = [...new Set(named)].filter(name => !existsSync(join(ROOT, 'plugin', 'test', `${name}.test.mjs`)))
  assert.deepEqual(absent, [], 'a feature claim must point at an existing test file')
})
