// An error that the client caused. The API sends its message back.
class ClientError extends Error {
  constructor (status, message) {
    super(message)
    this.status = status
  }
}

module.exports = { ClientError }
