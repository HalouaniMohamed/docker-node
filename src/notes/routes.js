const express = require('express')
const { ClientError } = require('../errors')

const MAX_TEXT_LENGTH = 1000
const MAX_LIMIT = 100

// Turns HTTP requests into calls to the repository. It does not know MongoDB.
function createNotesRouter (notes) {
  const router = express.Router()

  router.param('id', (req, res, next, id) => {
    if (!/^[0-9a-f]{24}$/i.test(id)) throw new ClientError(400, 'id must be 24 hexadecimal characters')
    next()
  })

  router.get('/', async (req, res) => {
    const limit = readInteger(req.query.limit, { name: 'limit', fallback: 20, min: 1, max: MAX_LIMIT })
    const skip = readInteger(req.query.skip, { name: 'skip', fallback: 0, min: 0, max: Number.MAX_SAFE_INTEGER })
    res.json(await notes.list({ limit, skip }))
  })

  router.post('/', async (req, res) => {
    const note = await notes.create(readText(req.body))
    res.status(201).location(`/notes/${note.id}`).json(note)
  })

  router.get('/:id', async (req, res) => {
    res.json(orNotFound(await notes.findById(req.params.id)))
  })

  router.put('/:id', async (req, res) => {
    res.json(orNotFound(await notes.update(req.params.id, readText(req.body))))
  })

  router.delete('/:id', async (req, res) => {
    orNotFound(await notes.remove(req.params.id))
    res.status(204).end()
  })

  return router
}

function readText (body) {
  const text = body?.text
  if (typeof text !== 'string' || text.trim() === '') {
    throw new ClientError(400, 'text must be a non-empty string')
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new ClientError(400, `text must have at most ${MAX_TEXT_LENGTH} characters`)
  }
  return text
}

function readInteger (value, { name, fallback, min, max }) {
  if (value === undefined) return fallback
  const number = /^\d+$/.test(value) ? Number(value) : NaN
  if (!(number >= min && number <= max)) {
    throw new ClientError(400, `${name} must be an integer from ${min} to ${max}`)
  }
  return number
}

function orNotFound (result) {
  if (!result) throw new ClientError(404, 'note not found')
  return result
}

module.exports = { createNotesRouter }
