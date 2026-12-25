const assert = require('node:assert/strict')
const { test } = require('node:test')
const { loadConfig } = require('../../src/config')

const CONNECTIONSTRING = 'mongodb://mongo:27017/notes'

test('uses port 8000 when SERVER_PORT is not set', () => {
  assert.deepEqual(loadConfig({ CONNECTIONSTRING }), { mongoUrl: CONNECTIONSTRING, port: 8000 })
})

test('refuses to start without a database address', () => {
  assert.throws(() => loadConfig({}), /CONNECTIONSTRING is missing/)
})

test('refuses a port that is not valid', () => {
  for (const SERVER_PORT of ['abc', '-1', '70000', '80.5']) {
    assert.throws(() => loadConfig({ CONNECTIONSTRING, SERVER_PORT }), /not a valid port/)
  }
})
