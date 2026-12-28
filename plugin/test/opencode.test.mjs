import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer as createHttpServer, request as httpRequest } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OPENCODE_SESSION_HEADER, isOpenCodeModel, opencodeSessionHeaders } from '../lib/opencode.js'
import { NodeGateway } from '../lib/runtime/gateway.js'
import { NodeControlServer } from '../lib/runtime/node-server.js'

test('OpenCode is recognised by provider name and official model URL only', () => {
  assert.equal(isOpenCodeModel({ provider: 'opencode-go' }), true)
  assert.equal(isOpenCodeModel({ url: 'https://opencode.ai/inference/go/v1/chat/completions' }), true)
  assert.equal(isOpenCodeModel({ url: 'https://api.opencode.ai/v1' }), true)
  assert.equal(isOpenCodeModel({ provider: 'deepseek', url: 'https://example.test/v1/chat/completions' }), false)
  assert.equal(isOpenCodeModel({ url: 'https://notopencode.ai/v1' }), false)
})

test('the OpenCode session header is added only for OpenCode and only with a non-empty session id', () => {
  assert.deepEqual(opencodeSessionHeaders({ provider: 'opencode-go', sessionId: 'call-1' }), { [OPENCODE_SESSION_HEADER]: 'call-1' })
  assert.deepEqual(opencodeSessionHeaders({ url: 'https://opencode.ai/zen/v1/chat/completions', sessionId: 'call-2' }), { [OPENCODE_SESSION_HEADER]: 'call-2' })
  assert.deepEqual(opencodeSessionHeaders({ provider: 'deepseek', sessionId: 'call-3' }), {})
  assert.deepEqual(opencodeSessionHeaders({ provider: 'opencode-go', sessionId: '' }), {})
})

test('the node control server forwards its model provider to the gateway', () => {
  const server = new NodeControlServer({ control: {} }, { modelURL: 'https://relay.example/v1', modelKey: 'k', model: 'm', modelProvider: 'opencode-go' })
  assert.equal(server.gateway.modelProvider, 'opencode-go')
})

test('the runtime model gateway attaches x-opencode-session to raw OpenCode upstream requests', async () => {
  const seen = []
  const upstream = createHttpServer(async (req, res) => {
    for await (const _chunk of req) { /* drain */ }
    seen.push({ headers: req.headers })
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end('{"ok":true}')
  })
  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve))
  const { port } = upstream.address()
  const dir = mkdtempSync(join(tmpdir(), 'mira-gateway-'))
  const socketPath = join(dir, 'node.sock')
  const gateway = new NodeGateway({ runtime: null }, {
    modelURL: `http://127.0.0.1:${port}/v1/chat/completions`, modelKey: 'test-upstream-key', model: 'test-model', modelProvider: 'opencode-go',
  })
  gateway.authorize = async () => ({})
  try {
    await gateway.listen(socketPath)
    const { token } = gateway.issue({}, 'node-session-1')
    const requestModel = () => new Promise((resolve, reject) => {
      const req = httpRequest({ socketPath, path: '/model', method: 'POST', headers: {
        authorization: `Bearer ${token}`, 'content-type': 'application/json',
      } }, res => {
        const chunks = []
        res.on('data', chunk => chunks.push(chunk))
        res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }))
      })
      req.on('error', reject)
      req.end(JSON.stringify({ model: 'test-model', messages: [{ role: 'user', content: 'hi' }], max_tokens: 10 }))
    })
    const first = await requestModel()
    assert.deepEqual(first, { status: 200, body: '{"ok":true}' })
    assert.equal(seen.at(-1).headers[OPENCODE_SESSION_HEADER], 'node-session-1')
    gateway.modelProvider = undefined
    const second = await requestModel()
    assert.deepEqual(second, { status: 200, body: '{"ok":true}' })
    assert.equal(seen.at(-1).headers[OPENCODE_SESSION_HEADER], undefined)
  } finally {
    await gateway.close()
    await new Promise(resolve => upstream.close(resolve))
    rmSync(dir, { recursive: true, force: true })
  }
})
