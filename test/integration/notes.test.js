const assert = require('node:assert/strict')
const { before, test } = require('node:test')

// These tests call a running API with a real MongoDB. They import no code from src/.
const url = process.env.API_URL || 'http://localhost:8000'

function send (method, path, body) {
  return fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  })
}

before(async () => {
  const deadline = Date.now() + 60000
  while (Date.now() < deadline) {
    const res = await send('GET', '/health/ready').catch(() => null)
    if (res?.ok) return
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  throw new Error(`${url} was not ready after 60 seconds`)
})

test('creates, reads, changes and deletes a note', async () => {
  const text = `note ${Date.now()}`

  const created = await send('POST', '/notes', { text })
  assert.equal(created.status, 201)
  const note = await created.json()
  assert.equal(note.text, text)

  const list = await (await send('GET', '/notes')).json()
  assert.deepEqual(list[0], note, 'the newest note is first in the list')

  const path = `/notes/${note.id}`
  assert.deepEqual(await (await send('GET', path)).json(), note)

  const changed = await send('PUT', path, { text: 'changed' })
  assert.deepEqual(await changed.json(), { ...note, text: 'changed' })
  assert.equal((await (await send('GET', path)).json()).text, 'changed')

  assert.equal((await send('DELETE', path)).status, 204)
  assert.equal((await send('GET', path)).status, 404)
})

test('limit and skip cut the list into pages', async () => {
  const ids = []
  for (const text of ['one', 'two', 'three']) {
    ids.unshift((await (await send('POST', '/notes', { text })).json()).id)
  }
  const page1 = await (await send('GET', '/notes?limit=2')).json()
  const page2 = await (await send('GET', '/notes?limit=1&skip=2')).json()
  assert.deepEqual([...page1, ...page2].map(note => note.id), ids)

  for (const id of ids) await send('DELETE', `/notes/${id}`)
})
