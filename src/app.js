const express = require('express')
const {
  MongoNetworkError,
  MongoServerSelectionError,
  MongoTopologyClosedError
} = require('mongodb')
const { ClientError } = require('./errors')
const { createNotesRouter } = require('./notes/routes')

const DATABASE_DOWN_ERRORS = [
  MongoNetworkError,
  MongoServerSelectionError,
  MongoTopologyClosedError
]

// Builds the API from its parts. The tests pass a fake `notes` and `pingDatabase`.
function createApp ({ notes, pingDatabase, logger = console }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '10kb' }))

  // Live: the process answers. Ready: the process can also reach its database.
  app.get('/health/live', (req, res) => res.json({ status: 'ok' }))
  app.get('/health/ready', async (req, res) => {
    await pingDatabase()
    res.json({ status: 'ok' })
  })

  app.use('/notes', createNotesRouter(notes))

  app.use((req) => {
    throw new ClientError(404, `no route for ${req.method} ${req.path}`)
  })

  // Express knows that this is the error handler because it has 4 arguments.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)

    // express.json() also sets a status, for example 400 for broken JSON.
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: error.message })
    }

    logger.error(`${req.method} ${req.path} failed:`, error)
    if (DATABASE_DOWN_ERRORS.some(type => error instanceof type)) {
      return res.status(503).json({ error: 'database unavailable' })
    }
    res.status(500).json({ error: 'internal error' })
  })

  return app
}

module.exports = { createApp }
