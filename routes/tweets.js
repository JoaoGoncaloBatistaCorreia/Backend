const express = require('express');
const router = express.Router();
const tweetController = require('../controllers/tweetController');
const likeController = require('../controllers/likeController');
const commentController = require('../controllers/commentController');
const upload = require('../middleware/upload');
const { authenticateTokenFromHeaders } = require('../middleware/auth');

router.use(authenticateTokenFromHeaders);

router.get('/', tweetController.index);
router.post('/', upload.single('imagem'), tweetController.store);
router.get('/:id', tweetController.show);
router.patch('/:id', upload.single('imagem'), tweetController.update);
router.delete('/:id', tweetController.delete);

router.post('/:id/image', upload.single('imagem'), tweetController.uploadImage);

router.post('/:id/like', likeController.like);
router.delete('/:id/like', likeController.unlike);

router.get('/:id/comments', commentController.index);
router.post('/:id/comments', commentController.store);
router.patch('/comments/:commentId', commentController.update);
router.delete('/comments/:commentId', commentController.delete);

module.exports = router;
