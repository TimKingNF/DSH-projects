/**
 * Options for one background model call made by the plugin itself.
 *
 * DSH routes background calls through the same `llm/stream` waterfall as conversation calls. Some adapters and
 * listeners need a session id there: OpenCode Go, for example, rejects requests without an `x-opencode-session`
 * header, which dsh-opencode-session derives from `options.sessionId`. A background call has no conversation of its
 * own, so give it a stable synthetic id per call kind — never borrow a real DSH session id, which another listener
 * could own or intercept.
 */
export function sideCallSessionId(kind) {
  const name = String(kind ?? '').trim()
  if (!name) throw new TypeError('a background model call needs a kind')
  return `mira-side-call:${name}`
}

export function sideCallStreamOptions(call, { kind, messages, system, signal }) {
  return { ...call.config, sessionId: sideCallSessionId(kind), messages, system, signal }
}
