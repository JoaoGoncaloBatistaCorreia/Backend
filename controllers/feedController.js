const { Op } = require('sequelize');
const { Users, Tweets, Follows, Likes } = require('../sequelize');
const { userToJSON } = require('../utils/formatters');

async function formatTweet(tweet, currentUserId) {
  const data = typeof tweet.toJSON === 'function' ? tweet.toJSON() : { ...tweet };
  const likesCount = await Likes.count({ where: { tweet_id: data.tweet_id } });
  const likedByMe = await Likes.findOne({ where: { tweet_id: data.tweet_id, utilizador_id: currentUserId } });
  if (data.autor) data.autor = userToJSON(data.autor);
  return { ...data, likes_count: likesCount, liked_by_me: Boolean(likedByMe) };
}

const feedController = {
  index: async (req, res) => {
    try {
      const following = await Follows.findAll({
        where: { seguidor_id: req.user.utilizador_id },
        attributes: ['seguido_id']
      });

      const followingIds = following.map(item => item.seguido_id);
      if (followingIds.length === 0) return res.json([]);

      const tweets = await Tweets.findAll({
        where: {
          utilizador_id: { [Op.in]: followingIds }
        },
        include: [{ model: Users, as: 'autor' }],
        order: [['created_at', 'DESC'], ['tweet_id', 'DESC']]
      });

      const result = await Promise.all(tweets.map(tweet => formatTweet(tweet, req.user.utilizador_id)));
      return res.json(result);
    } catch (error) {
      console.error('Erro ao gerar feed:', error);
      return res.status(500).json({ message: 'Erro interno ao gerar feed.' });
    }
  }
};

module.exports = feedController;
