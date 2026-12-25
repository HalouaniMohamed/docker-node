const { ObjectId } = require('mongodb')

// The only file that knows how notes are stored in MongoDB.
function createNotesRepository (db) {
  const collection = db.collection('notes')

  return {
    async list ({ limit, skip }) {
      const documents = await collection.find().sort({ _id: -1 }).skip(skip).limit(limit).toArray()
      return documents.map(toNote)
    },

    async create (text) {
      const document = { text, createDate: new Date() }
      const { insertedId } = await collection.insertOne(document)
      return toNote({ ...document, _id: insertedId })
    },

    async findById (id) {
      return toNote(await collection.findOne({ _id: new ObjectId(id) }))
    },

    async update (id, text) {
      return toNote(await collection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { text } },
        { returnDocument: 'after' }
      ))
    },

    async remove (id) {
      const { deletedCount } = await collection.deleteOne({ _id: new ObjectId(id) })
      return deletedCount === 1
    }
  }
}

function toNote (document) {
  if (!document) return null
  return { id: document._id.toString(), text: document.text, createDate: document.createDate }
}

module.exports = { createNotesRepository }
