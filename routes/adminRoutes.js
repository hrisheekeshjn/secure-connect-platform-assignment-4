const router = require('express').Router();
const { listUsers } = require('../controllers/adminController');
const { authenticateToken, allowRoles } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/users', authenticateToken, allowRoles('admin'), asyncHandler(listUsers));
module.exports = router;
