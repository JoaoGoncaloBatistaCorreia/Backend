const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const followController = require('../controllers/followController');
const { authenticateTokenFromHeaders } = require('../middleware/auth');

router.use(authenticateTokenFromHeaders);

router.get('/', userController.index);
router.get('/me', userController.me);
router.get('/:id', userController.show);
router.patch('/:id', userController.update);
router.delete('/:id', userController.delete);

router.post('/:id/follow', followController.follow);
router.delete('/:id/follow', followController.unfollow);
router.get('/:id/following', followController.following);
router.get('/:id/followers', followController.followers);

module.exports = router;
