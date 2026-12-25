const { setTimeout: sleep } = require('node:timers/promises')
const { MongoClient } = require('mongodb')
const { createApp } = require('./app')
const { loadConfig } = require('./config')
const { createNotesRepository } = require('./notes/repository')

const SHUTDOWN_TIMEOUT_MS = 8000 // docker stop kills the process after 10 seconds

function main () {
  const config = loadConfig()

  // With the default limits, a request can wait 30 seconds or more for MongoDB.
  const client = new MongoClient(config.mongoUrl, {
    serverSelectionTimeoutMS: 3000, // to find a server
    connectTimeoutMS: 3000, // to open a connection
    socketTimeoutMS: 3000 // to get an answer
  })
  const db = client.db()

  const app = createApp({
    notes: createNotesRepository(db),
    pingDatabase: () => db.command({ ping: 1 })
  })

  const server = app.listen(config.port, (error) => {
    if (error) throw error
    console.info(`Listening on port ${config.port}`)
  })

  // Not awaited: the API listens at once, and answers 503 until MongoDB is there.
  connectWithRetry(client)

  // docker stop sends SIGTERM. Finish the open requests, then close MongoDB.
  function shutdown (signal) {
    console.info(`${signal} received, stopping`)
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref()
    server.close(async () => {
      await client.close()
      console.info('Stopped')
    })
  }
  process.once('SIGTERM', shutdown)
  process.once('SIGINT', shutdown)
}

// The driver connects again after a cut, but only if the first connection worked.
// MongoDB can start after the API, so try the first connection until it works.
async function connectWithRetry (client) {
  while (true) {
    try {
      await client.connect()
      console.info('Connected to MongoDB')
      return
    } catch (error) {
      console.warn(`MongoDB does not answer, trying again: ${error.message}`)
      await sleep(1000, undefined, { ref: false })
    }
  }
}

main()
