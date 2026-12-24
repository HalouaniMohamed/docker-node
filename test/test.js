const assert = require('assert')

const url = process.env.API_URL || 'http://localhost:8000'

// The API and the database start together, so wait for the first good answer.
async function waitForApi () {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${url}/notes`)
      if (res.ok) return
    } catch (err) {
      // not ready yet
    }
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  throw new Error(`No answer from ${url}`)
}

describe('notes API', function () {
  this.timeout(40000)
  before(waitForApi)

  it('saves a note and finds it again in the list', async function () {
    const text = `note ${Date.now()}`
    const res = await fetch(`${url}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    })
    assert.ok(res.ok, `POST answered ${res.status}`)

    const list = await (await fetch(`${url}/notes`)).text()
    assert.ok(list.includes(text), 'the new note is not in the list')
  })
})
