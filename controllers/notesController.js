const { ObjectId } = require('mongodb');
const { getDB } = require('../config/db');
const appEvents = require('../utils/appEvents');

function validId(id) { return ObjectId.isValid(id); }

async function createNote(req, res) {
  const { title, content } = req.body;
  if (!title || !content || typeof title !== 'string' || typeof content !== 'string') {
    return res.status(400).json({ message: 'title and content are required as strings' });
  }
  if (title.trim().length > 120) return res.status(400).json({ message: 'Title cannot exceed 120 characters' });

  const now = new Date();
  const note = {
    title: title.trim(), content: content.trim(),
    ownerId: req.user._id,
    createdAt: now, updatedAt: now
  };
  const result = await getDB().collection('notes').insertOne(note);
  note._id = result.insertedId;
  appEvents.emit('note:created', { noteId: note._id.toString(), username: req.user.username });
  return res.status(201).json({ message: 'Note created successfully', note });
}

async function getNotes(req, res) {
  const notes = await getDB().collection('notes')
    .find({ ownerId: req.user._id }).sort({ updatedAt: -1 }).toArray();
  return res.json({ count: notes.length, notes });
}

async function getNoteById(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid note id' });
  const note = await getDB().collection('notes').findOne({
    _id: new ObjectId(req.params.id), ownerId: req.user._id
  });
  if (!note) return res.status(404).json({ message: 'Note not found' });
  return res.json({ note });
}

async function updateNote(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid note id' });
  const { title, content } = req.body;
  if (title === undefined && content === undefined) {
    return res.status(400).json({ message: 'Provide title or content to update' });
  }
  const updates = { updatedAt: new Date() };
  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120)
      return res.status(400).json({ message: 'Title must be 1–120 characters' });
    updates.title = title.trim();
  }
  if (content !== undefined) {
    if (typeof content !== 'string' || !content.trim())
      return res.status(400).json({ message: 'Content cannot be empty' });
    updates.content = content.trim();
  }
  const result = await getDB().collection('notes').findOneAndUpdate(
    { _id: new ObjectId(req.params.id), ownerId: req.user._id },
    { $set: updates }, { returnDocument: 'after' }
  );
  if (!result) return res.status(404).json({ message: 'Note not found' });
  appEvents.emit('note:updated', { noteId: req.params.id, username: req.user.username });
  return res.json({ message: 'Note updated successfully', note: result });
}

async function deleteNote(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid note id' });
  const result = await getDB().collection('notes').deleteOne({
    _id: new ObjectId(req.params.id), ownerId: req.user._id
  });
  if (!result.deletedCount) return res.status(404).json({ message: 'Note not found' });
  appEvents.emit('note:deleted', { noteId: req.params.id, username: req.user.username });
  return res.json({ message: 'Note deleted successfully' });
}

module.exports = { createNote, getNotes, getNoteById, updateNote, deleteNote };
