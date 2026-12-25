// Reads the settings from the environment, and stops early if one is wrong.
function loadConfig (env = process.env) {
  const mongoUrl = env.CONNECTIONSTRING
  if (!mongoUrl) {
    throw new Error('CONNECTIONSTRING is missing, for example mongodb://mongo:27017/notes')
  }

  const port = Number(env.SERVER_PORT || 8000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`SERVER_PORT is not a valid port: ${env.SERVER_PORT}`)
  }

  return { mongoUrl, port }
}

module.exports = { loadConfig }
