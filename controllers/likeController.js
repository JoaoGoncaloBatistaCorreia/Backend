const { Likes, Tweets } = require('../sequelize');

const likeController = {
  like: async (req, res) => {
    try {
      const tweetId = Number(req.params.id);
      const userId = Number(req.user.utilizador_id);

      const tweet = await Tweets.findByPk(tweetId);
      if (!tweet) {
        return res.status(404).json({ message: 'Tweet não encontrado.' });
      }

      const exists = await Likes.findOne({ where: { tweet_id: tweetId, utilizador_id: userId } });
      if (exists) return res.status(409).json({ message: 'Já gostaste deste tweet.' });

      await Likes.create({ tweet_id: tweetId, utilizador_id: userId });
      return res.status(201).json({ message: 'Like adicionado.' });
    } catch (error) {
      console.error('Erro ao gostar do tweet:', error);
      return res.status(500).json({ message: 'Erro interno ao gostar do tweet.' });
    }
  },

  unlike: async (req, res) => {
    try {
      const tweetId = Number(req.params.id);
      const userId = Number(req.user.utilizador_id);

      const deleted = await Likes.destroy({ where: { tweet_id: tweetId, utilizador_id: userId } });
      if (!deleted) return res.status(404).json({ message: 'Like não encontrado.' });

      return res.json({ message: 'Like removido.' });
    } catch (error) {
      console.error('Erro ao remover like:', error);
      return res.status(500).json({ message: 'Erro interno ao remover like.' });
    }
  }
};

module.exports = likeController;
