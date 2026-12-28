import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const client = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
const patch = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')

test('the plugin never shadows DSH\'s single sidebar.workspaces slot and keeps its own sidebar entries', () => {
  assert.doesNotMatch(client, /name:\s*["']sidebar\.workspaces["']/)
  assert.doesNotMatch(client, /name:\s*["']sidebar\.workspaces["'][^)]*WorkspaceProjects/)
  assert.match(client, /name:\s*"sidebar\.panellist"/)
  assert.match(client, /label:\s*\(\)\s*=>\s*t\("panel"\)/)
  assert.match(client, /label:\s*\(\)\s*=>\s*"个人助理"/)
})

test('the bundle patch leaves DSH\'s native trajectory view enabled', () => {
  assert.match(patch, /id:\s*mira-projects/)
  assert.doesNotMatch(patch, /id:\s*ui-trajectory/)
})
