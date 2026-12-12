const router = require('express').Router();
const { signup, login, me } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.post('/signup', asyncHandler(signup));
router.post('/login', asyncHandler(login));
router.get('/me', authenticateToken, asyncHandler(me));

module.exports = router;
