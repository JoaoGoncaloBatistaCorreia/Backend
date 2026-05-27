const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateTokenFromHeaders, requireAdmin } = require('../middleware/auth');

router.use(authenticateTokenFromHeaders);
router.use(requireAdmin);

router.get('/users', adminController.users);
router.patch('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

router.get('/tweets', adminController.tweets);
router.patch('/tweets/:id', adminController.updateTweet);
router.delete('/tweets/:id', adminController.deleteTweet);

module.exports = router;
