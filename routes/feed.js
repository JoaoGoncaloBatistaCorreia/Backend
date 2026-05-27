const express = require('express');
const router = express.Router();
const feedController = require('../controllers/feedController');
const { authenticateTokenFromHeaders } = require('../middleware/auth');

router.use(authenticateTokenFromHeaders);
router.get('/', feedController.index);

module.exports = router;
