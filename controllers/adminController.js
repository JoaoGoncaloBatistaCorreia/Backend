const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const { Users, Tweets, Follows, Likes, Comments } = require('../sequelize');
const { userToJSON, usersToJSON } = require('../utils/formatters');

const adminController = {
  users: async (req, res) => {
    try {
      const users = await Users.findAll({ order: [['utilizador_id', 'ASC']] });
      return res.json(usersToJSON(users));
    } catch (error) {
      console.error('Erro no backoffice de utilizadores:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  updateUser: async (req, res) => {
    try {
      const user = await Users.findByPk(req.params.id);
      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });

      const allowedFields = ['arroba', 'nome', 'datanasc', 'email', 'phone', 'bio', 'is_admin'];
      const updates = {};

      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) updates[field] = req.body[field];
      });

      if (updates.arroba && !String(updates.arroba).startsWith('@')) updates.arroba = `@${updates.arroba}`;
      if (req.body.password || req.body.pass) updates.pass = await bcrypt.hash(req.body.password || req.body.pass, 10);

      await user.update(updates);
      return res.json({ message: 'Utilizador atualizado no backoffice.', user: userToJSON(user) });
    } catch (error) {
      console.error('Erro ao atualizar utilizador no backoffice:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  deleteUser: async (req, res) => {
    try {
      const userId = req.params.id;
      const user = await Users.findByPk(userId);
      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });

      const tweets = await Tweets.findAll({ where: { utilizador_id: userId }, attributes: ['tweet_id'] });
      const tweetIds = tweets.map(tweet => tweet.tweet_id);

      if (tweetIds.length > 0) {
        await Likes.destroy({ where: { tweet_id: { [Op.in]: tweetIds } } });
        await Comments.destroy({ where: { tweet_id: { [Op.in]: tweetIds } } });
      }

      await Comments.destroy({ where: { utilizador_id: userId } });
      await Likes.destroy({ where: { utilizador_id: userId } });
      await Follows.destroy({ where: { [Op.or]: [{ seguidor_id: userId }, { seguido_id: userId }] } });
      await Tweets.destroy({ where: { utilizador_id: userId } });
      await user.destroy();

      return res.json({ message: 'Utilizador eliminado no backoffice.' });
    } catch (error) {
      console.error('Erro ao eliminar utilizador no backoffice:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  tweets: async (req, res) => {
    try {
      const tweets = await Tweets.findAll({
        include: [{ model: Users, as: 'autor' }],
        order: [['created_at', 'DESC'], ['tweet_id', 'DESC']]
      });

      const result = tweets.map(tweet => {
        const data = tweet.toJSON();
        if (data.autor) data.autor = userToJSON(data.autor);
        return data;
      });

      return res.json(result);
    } catch (error) {
      console.error('Erro no backoffice de tweets:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  updateTweet: async (req, res) => {
    try {
      const tweet = await Tweets.findByPk(req.params.id);
      if (!tweet) {
        return res.status(404).json({ message: 'Tweet não encontrado.' });
      }

      const updates = {};
      if (req.body.conteudo !== undefined) {
        if (!req.body.conteudo) return res.status(400).json({ message: 'Conteúdo obrigatório.' });
        if (req.body.conteudo.length > 280) return res.status(400).json({ message: 'Tweet não pode ultrapassar 280 caracteres.' });
        updates.conteudo = req.body.conteudo;
      }
      if (req.body.imagem !== undefined) updates.imagem = req.body.imagem;

      await tweet.update(updates);
      return res.json({ message: 'Tweet atualizado no backoffice.', tweet });
    } catch (error) {
      console.error('Erro ao atualizar tweet no backoffice:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  deleteTweet: async (req, res) => {
    try {
      const tweet = await Tweets.findByPk(req.params.id);
      if (!tweet) {
        return res.status(404).json({ message: 'Tweet não encontrado.' });
      }

      await Likes.destroy({ where: { tweet_id: req.params.id } });
      await Comments.destroy({ where: { tweet_id: req.params.id } });
      await tweet.destroy();

      return res.json({ message: 'Tweet eliminado no backoffice.' });
    } catch (error) {
      console.error('Erro ao eliminar tweet no backoffice:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  }
};

module.exports = adminController;
