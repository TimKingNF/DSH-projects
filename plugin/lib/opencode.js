/** OpenCode's relay requires a stable, non-empty session header on every inference request. */
export const OPENCODE_SESSION_HEADER = 'x-opencode-session'

/**
 * Whether a request is going to OpenCode. The provider name catches custom gateways; the URL catches the official
 * OpenCode Go / Zen endpoints when the raw HTTP client only knows its model URL.
 */
export function isOpenCodeModel({ provider, url } = {}) {
  const name = String(provider ?? '').trim().toLowerCase()
  if (name === 'opencode' || name === 'opencode-go' || name === 'opencode-zen') return true
  try {
    const host = new URL(url).hostname.toLowerCase()
    return host === 'opencode.ai' || host.endsWith('.opencode.ai')
  } catch {
    return false
  }
}

/** The header to merge into an OpenCode inference request; empty for every other model route. */
export function opencodeSessionHeaders({ provider, url, sessionId } = {}) {
  const value = typeof sessionId === 'string' ? sessionId.trim() : ''
  if (!value || !isOpenCodeModel({ provider, url })) return {}
  return { [OPENCODE_SESSION_HEADER]: value }
}
