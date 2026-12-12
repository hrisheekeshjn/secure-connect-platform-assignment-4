const router = require('express').Router();
const notes = require('../controllers/notesController');
const { authenticateToken } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.use(authenticateToken);
router.route('/').post(asyncHandler(notes.createNote)).get(asyncHandler(notes.getNotes));
router.route('/:id')
  .get(asyncHandler(notes.getNoteById))
  .put(asyncHandler(notes.updateNote))
  .delete(asyncHandler(notes.deleteNote));

module.exports = router;
