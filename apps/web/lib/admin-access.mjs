import {constants, createPrivateKey, privateDecrypt, timingSafeEqual} from 'node:crypto'

export const STUDIO_URL = 'https://sanjaybaskar-portfolio-studio.vercel.app/'
const sixDigits = /^\d{6}$/
const cipherPattern = /^rsa-oaep-v1:[A-Za-z0-9+/]{342}==$/u
const configUrl = new URL('https://m85wpxjx.api.sanity.io/v2025-02-19/data/query/production')
configUrl.searchParams.set('query', '*[_type == "adminAccess" && _id == "adminAccess"][0]{enabled,encryptedPasscode}')
configUrl.searchParams.set('perspective', 'published')

export async function getAdminAccess(token, fetcher = fetch) {
  const response = await fetcher(configUrl.href, {
    headers: token ? {Authorization: 'Bearer ' + token} : {}, cache: 'no-store',
    signal: AbortSignal.timeout(5000)
  })
  if (!response.ok) throw new Error('Configuration unavailable')
  return (await response.json()).result
}

// Fail closed for absent, malformed, disabled, or undecryptable configurations.
export function verifyAdminPasscode(pin, config, keyJson) {
  if (typeof pin !== 'string' || !sixDigits.test(pin) || config?.enabled !== true || typeof config.encryptedPasscode !== 'string' || !cipherPattern.test(config.encryptedPasscode) || !keyJson) return false
  try {
    const key = createPrivateKey({key: JSON.parse(keyJson), format: 'jwk'})
    if (key.asymmetricKeyType !== 'rsa' || key.asymmetricKeyDetails?.modulusLength !== 2048) return false
    const stored = privateDecrypt({key, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256'}, Buffer.from(config.encryptedPasscode.slice('rsa-oaep-v1:'.length), 'base64'))
    const supplied = Buffer.from(pin, 'ascii')
    try { return stored.length === supplied.length && timingSafeEqual(stored, supplied) }
    finally { stored.fill(0); supplied.fill(0) }
  } catch { return false }
}

// Best-effort per-instance throttle. A distributed edge/WAF rule is needed for
// a global limit across Vercel instances. The PIN is NOT an authorization boundary.
export function createAttemptLimiter({limit = 5, windowMs = 5 * 60 * 1000, maxKeys = 2048, now = Date.now} = {}) {
  const attempts = new Map()
  return key => {
    const time = now()
    let entry = attempts.get(key)
    if (entry && entry.until <= time) { attempts.delete(key); entry = undefined }
    if (!entry) {
      if (attempts.size >= maxKeys) {
        for (const [id, item] of attempts) if (item.until <= time) attempts.delete(id)
        if (attempts.size >= maxKeys) return Math.ceil(windowMs / 1000)
      }
      entry = {count: 0, until: time + windowMs}; attempts.set(key, entry)
    }
    if (entry.count >= limit) return Math.max(1, Math.ceil((entry.until - time) / 1000))
    entry.count++
    return 0
  }
}

function json(status, data, extra = {}) {
  return Response.json(data, {status, headers: {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', ...extra}})
}
async function parseSmallJson(request) {
  if (!request.body || Number(request.headers.get('content-length')) > 128) throw new Error('Invalid input')
  const reader = request.body.getReader()
  let size = 0, body = ''
  const decoder = new TextDecoder('utf-8', {fatal: true})
  try {
    while (true) {
      const {done, value} = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 128) { await reader.cancel(); throw Error('Invalid input') }
      body += decoder.decode(value, {stream: true})
    }
    return JSON.parse(body + decoder.decode())
  } finally { reader.releaseLock() }
}
const limitAttempt = createAttemptLimiter()
export function createAdminHandler({getConfig = () => getAdminAccess(process.env.SANITY_READ_TOKEN), privateKey = () => process.env.ADMIN_ACCESS_PRIVATE_KEY, checkLimit = limitAttempt} = {}) {
  return async request => {
    if (request.headers.get('origin') !== new URL(request.url).origin || (request.headers.get('sec-fetch-site') && request.headers.get('sec-fetch-site') !== 'same-origin')) return json(403, {ok: false})
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json(415, {ok: false})
    // On Vercel this header is supplied by the trusted platform; locally use one bucket.
    const key = (process.env.VERCEL ? request.headers.get('x-forwarded-for')?.split(',')[0].trim() : null) || 'local'
    const retry = checkLimit(key.slice(0, 100))
    if (retry) return json(429, {ok: false}, {'Retry-After': String(retry)})
    let pin
    try { ({pin} = await parseSmallJson(request)) } catch { return json(400, {ok: false}) }
    if (typeof pin !== 'string' || !sixDigits.test(pin)) return json(400, {ok: false})
    try {
      const secret = privateKey()
      if (!secret) return json(503, {ok: false})
      const config = await getConfig()
      if (config?.enabled !== true || !config.encryptedPasscode) return json(503, {ok: false})
      if (!verifyAdminPasscode(pin, config, secret)) return json(401, {ok: false})
      // Never accept an arbitrary or CMS-configured redirect destination.
      return json(200, {ok: true, url: STUDIO_URL})
    } catch { return json(503, {ok: false}) }
  }
}
