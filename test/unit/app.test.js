const assert = require('node:assert/strict')
const { after, before, beforeEach, describe, it } = require('node:test')
const { MongoServerSelectionError } = require('mongodb')
const { createApp } = require('../../src/app')

const ID = 'a'.repeat(24)
const NOTE = { id: ID, text: 'hello', createDate: '2026-01-01T00:00:00.000Z' }

// These tests replace MongoDB with a fake, so they are fast and need no container.
describe('notes API without a database', () => {
  const notes = {} // each test adds the functions that it needs
  let server, url, pingDatabase, logged

  before(async () => {
    const app = createApp({
      notes,
      pingDatabase: () => pingDatabase(),
      logger: { error: (...args) => logged.push(args) }
    })
    await new Promise(resolve => { server = app.listen(0, resolve) })
    url = `http://localhost:${server.address().port}`
  })
  after(() => server.close())
  beforeEach(() => {
    pingDatabase = async () => {}
    logged = []
  })

  function send (method, path, body) {
    return fetch(url + path, { method, body, headers: { 'Content-Type': 'application/json' } })
  }

  async function assertError (res, status, message) {
    assert.equal(res.status, status)
    assert.match((await res.json()).error, message)
  }

  it('answers 201 with the address of a new note', async () => {
    notes.create = async text => ({ ...NOTE, text })
    const res = await send('POST', '/notes', '{"text":"hello"}')
    assert.equal(res.status, 201)
    assert.equal(res.headers.get('location'), `/notes/${ID}`)
    assert.deepEqual(await res.json(), NOTE)
  })

  it('refuses a text that is missing, empty, too long or not a string', async () => {
    const bodies = [undefined, '{}', '{"text":"  "}', '{"text":{"$gt":""}}', JSON.stringify({ text: 'x'.repeat(1001) })]
    for (const body of bodies) {
      await assertError(await send('POST', '/notes', body), 400, /text must/)
    }
  })

  it('answers 400 for broken JSON', async () => {
    await assertError(await send('POST', '/notes', '{bad'), 400, /JSON/)
  })

  it('passes limit and skip to the list, with default values', async () => {
    const calls = []
    notes.list = async options => { calls.push(options); return [] }
    await send('GET', '/notes')
    await send('GET', '/notes?limit=5&skip=10')
    assert.deepEqual(calls, [{ limit: 20, skip: 0 }, { limit: 5, skip: 10 }])
  })

  it('refuses a limit that is not from 1 to 100', async () => {
    for (const limit of ['0', '101', 'abc', '-1', '']) {
      await assertError(await send('GET', `/notes?limit=${limit}`), 400, /limit must/)
    }
  })

  it('answers 400 for an id with the wrong format', async () => {
    await assertError(await send('GET', '/notes/nope'), 400, /id must/)
  })

  it('answers 404 when the note does not exist', async () => {
    notes.findById = notes.update = async () => null
    notes.remove = async () => false
    await assertError(await send('GET', `/notes/${ID}`), 404, /not found/)
    await assertError(await send('PUT', `/notes/${ID}`, '{"text":"x"}'), 404, /not found/)
    await assertError(await send('DELETE', `/notes/${ID}`), 404, /not found/)
  })

  it('answers 404 for an unknown route', async () => {
    await assertError(await send('GET', '/other'), 404, /no route/)
  })

  it('hides the details of an unexpected error, but logs them', async () => {
    notes.list = async () => { throw new Error('secret detail') }
    await assertError(await send('GET', '/notes'), 500, /^internal error$/)
    assert.match(String(logged[0][1]), /secret detail/)
  })

  it('stays live but not ready when the database is down', async () => {
    pingDatabase = async () => { throw new MongoServerSelectionError('down', {}) }
    assert.equal((await send('GET', '/health/live')).status, 200)
    await assertError(await send('GET', '/health/ready'), 503, /database unavailable/)
  })
})
