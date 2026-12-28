// The random key stays in the browser. D1 only needs its digest to deduplicate likes.
async function digest(key) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
}

export default {
  async fetch(request, env) {
    const {method, headers} = request
    if (new URL(request.url).pathname !== '/likes') return new Response(null, {status:404})
    if (headers.get('Origin') !== env.SITE_ORIGIN) return new Response(null, {status:403})
    const cors = {
      'Access-Control-Allow-Origin': env.SITE_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
      'Access-Control-Allow-Headers': 'X-Like-Key',
      'Access-Control-Max-Age': '3600',
      'Cache-Control': 'no-store',
      'Vary': 'Origin'
    }
    const empty = status => new Response(null, {status, headers:cors})
    if (method === 'OPTIONS') return empty(204)
    if (!['GET', 'PUT', 'DELETE'].includes(method)) return empty(405)
    const key = headers.get('X-Like-Key')
    if ((method !== 'GET' || key !== null) &&
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key)) {
      return empty(400)
    }

    try {
      const db = env.DB
      const hash = key ? await digest(key) : null
      const read = db.prepare(`
        SELECT likes AS count, EXISTS(SELECT 1 FROM likes WHERE browser_hash = ?) AS liked
        FROM totals WHERE id = 1
      `).bind(hash)
      let row
      if (method === 'GET') {
        row = await read.first()
      } else {
        const limit = await env.WRITES.limit({key:headers.get('CF-Connecting-IP') || 'local'})
        if (!limit.success) return empty(429)
        // Identical retries are harmless. Read both values in the same transaction.
        const write = method === 'PUT'
          ? 'INSERT INTO likes (browser_hash) VALUES (?) ON CONFLICT DO NOTHING'
          : 'DELETE FROM likes WHERE browser_hash = ?'
        const [, result] = await db.batch([db.prepare(write).bind(hash), read])
        row = result.results[0]
      }
      return Response.json({count:row.count, liked:Boolean(row.liked)}, {headers:cors})
    } catch {
      return empty(503)
    }
  }
}
