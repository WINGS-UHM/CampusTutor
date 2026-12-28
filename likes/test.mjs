// Run against an isolated local D1 instance. Never change a production total in tests.
import assert from 'node:assert/strict'
import test from 'node:test'

const endpoint = 'http://127.0.0.1:8787/likes'
const site = 'http://127.0.0.1:8734'
function request(method, key, origin = site) {
  const headers = {Origin:origin}
  if (key) headers['X-Like-Key'] = key
  return fetch(endpoint, {method, headers})
}

test('restrict requests to the site and reject malformed or missing keys', async () => {
  assert.equal((await request('OPTIONS')).headers.get('Access-Control-Allow-Origin'), site)
  assert.equal((await request('PUT', crypto.randomUUID(), 'https://example.org')).status, 403)
  assert.equal((await request('POST')).status, 405)
  assert.equal((await request('PUT')).status, 400)
  assert.equal((await request('DELETE', 'bad')).status, 400)
})

test('two visitors, simultaneous submissions, retries and cancellation', async () => {
  const a = crypto.randomUUID()
  const b = crypto.randomUUID()
  async function state(method, key) {
    const response = await request(method, key)
    assert.equal(response.status, 200)
    return response.json()
  }
  const {count} = await state('GET')
  try {
    await Promise.all([a, a, b, a, b].map(key => state('PUT', key)))
    assert.deepEqual(await state('GET'), {count:count+2, liked:false})
    assert.deepEqual(await state('GET', a), {count:count+2, liked:true})
    await state('DELETE', a)
    assert.deepEqual(await state('DELETE', a), {count:count+1, liked:false})
    assert.deepEqual(await state('GET', b), {count:count+1, liked:true})
  } finally {
    await state('DELETE', a)
    await state('DELETE', b)
  }
  assert.deepEqual(await state('GET'), {count, liked:false})
})
