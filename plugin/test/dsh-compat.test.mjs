import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { satisfies } from 'semver'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
// DSH evaluates engines.dsh with includePrerelease: true (dsh-app-boot plugin-compatibility).
const accepts = version => satisfies(version, manifest.engines.dsh, { includePrerelease: true })

test('the plugin declares both tested DSH lines and neither untested one', () => {
  for (const version of ['0.3.0-rc.5', '0.3.0', '0.4.0-rc.1', '0.4.0']) assert.equal(accepts(version), true, `${version} must load`)
  for (const version of ['0.3.0-rc.4', '0.4.0-alpha.3', '0.5.0-0', '0.5.0-alpha.1']) assert.equal(accepts(version), false, `${version} is outside the tested range`)
})

test('the DSH peer ranges agree with engines.dsh and Cordis covers both hosts', () => {
  const dshPeers = Object.entries(manifest.peerDependencies).filter(([name]) => name.startsWith('@deepseek-ai/dsh'))
  assert.equal(dshPeers.length, 3)
  for (const [name, range] of dshPeers) assert.equal(range, manifest.engines.dsh, name)
  for (const version of ['4.2.1', '4.3.0']) assert.equal(satisfies(version, manifest.peerDependencies['@deepseek-ai/cordis']), true, `cordis ${version}`)
})
