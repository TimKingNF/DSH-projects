import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sideCallSessionId, sideCallStreamOptions } from '../lib/side-call.js'

test('background model calls carry a stable synthetic session id per kind, never a real session id', () => {
  const digest = sideCallSessionId('mira-board-digest')
  assert.equal(digest, 'mira-side-call:mira-board-digest')
  assert.equal(sideCallSessionId('mira-board-digest'), digest)
  assert.notEqual(sideCallSessionId('mira-owed-replies'), digest)
  assert.throws(() => sideCallSessionId(''), TypeError)
})

test('background stream options preserve the prepared config and pass sessionId to the llm/stream waterfall', () => {
  const call = { config: { provider: 'opencode-go', model: 'deepseek-v4.1-flash', maxTokens: 6000 } }
  const messages = [{ role: 'user', content: [] }]
  const signal = new AbortController().signal
  const options = sideCallStreamOptions(call, { kind: 'mira-board-digest', messages, system: 'summary', signal })
  assert.deepEqual(options, {
    provider: 'opencode-go', model: 'deepseek-v4.1-flash', maxTokens: 6000,
    sessionId: 'mira-side-call:mira-board-digest', messages, system: 'summary', signal,
  })
  const source = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8')
  assert.match(source, /call\.stream\(sideCallStreamOptions\(call, \{ kind, messages, system, signal \}\)\)/)
})
