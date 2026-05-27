const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Users, Tweets, Follows, Likes, Comments } = require('../sequelize');
const { userToJSON, usersToJSON } = require('../utils/formatters');

function normalizeArroba(arroba) {
  if (!arroba) return arroba;
  return arroba.startsWith('@') ? arroba : `@${arroba}`;
}

function isSelfOrAdmin(req, userId) {
  return Number(req.user.utilizador_id) === Number(userId) || req.user.is_admin === true;
}

const userController = {
  index: async (req, res) => {
    try {
      const users = await Users.findAll({
        order: [['utilizador_id', 'ASC']]
      });
      return res.json(usersToJSON(users));
    } catch (error) {
      console.error('Erro ao listar utilizadores:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  me: async (req, res) => {
    try {
      const user = await Users.findByPk(req.user.utilizador_id);
      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });
      return res.json(userToJSON(user));
    } catch (error) {
      console.error('Erro ao obter perfil:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  show: async (req, res) => {
    try {
      const { id } = req.params;
      const user = await Users.findByPk(id, {
        include: [{
          model: Tweets,
          as: 'tweets',
          required: false,
          order: [['created_at', 'DESC']]
        }]
      });

      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });

      const seguidores = await Follows.count({ where: { seguido_id: id } });
      const seguindo = await Follows.count({ where: { seguidor_id: id } });
      const totalTweets = await Tweets.count({
        where: { utilizador_id: id }
      });

      return res.json({
        ...userToJSON(user),
        estatisticas: { seguidores, seguindo, tweets: totalTweets }
      });
    } catch (error) {
      console.error('Erro ao obter utilizador:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isSelfOrAdmin(req, id)) {
        return res.status(403).json({ message: 'Só podes editar o teu próprio perfil ou ser administrador.' });
      }

      const user = await Users.findByPk(id);
      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });

      const allowedFields = ['arroba', 'nome', 'datanasc', 'email', 'phone', 'bio'];
      const updates = {};

      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) updates[field] = req.body[field];
      });

      if (updates.arroba) updates.arroba = normalizeArroba(updates.arroba);

      if (req.body.password || req.body.pass) {
        updates.pass = await bcrypt.hash(req.body.password || req.body.pass, 10);
      }

      if (req.user.is_admin === true && req.body.is_admin !== undefined) {
        updates.is_admin = req.body.is_admin === true || req.body.is_admin === 'true' || req.body.is_admin === 1 || req.body.is_admin === '1';
      }

      await user.update(updates);
      return res.json({ message: 'Utilizador atualizado com sucesso.', user: userToJSON(user) });
    } catch (error) {
      console.error('Erro ao atualizar utilizador:', error);
      return res.status(500).json({ message: 'Erro interno ao atualizar utilizador.' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isSelfOrAdmin(req, id)) {
        return res.status(403).json({ message: 'Só podes apagar o teu próprio perfil ou ser administrador.' });
      }

      const user = await Users.findByPk(id);
      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });

      const tweets = await Tweets.findAll({ where: { utilizador_id: id }, attributes: ['tweet_id'] });
      const tweetIds = tweets.map(tweet => tweet.tweet_id);

      if (tweetIds.length > 0) {
        await Likes.destroy({ where: { tweet_id: { [Op.in]: tweetIds } } });
        await Comments.destroy({ where: { tweet_id: { [Op.in]: tweetIds } } });
      }

      await Comments.destroy({ where: { utilizador_id: id } });
      await Likes.destroy({ where: { utilizador_id: id } });
      await Follows.destroy({
        where: {
          [Op.or]: [{ seguidor_id: id }, { seguido_id: id }]
        }
      });
      await Tweets.destroy({ where: { utilizador_id: id } });
      await user.destroy();

      return res.json({ message: 'Utilizador eliminado com sucesso.' });
    } catch (error) {
      console.error('Erro ao eliminar utilizador:', error);
      return res.status(500).json({ message: 'Erro interno ao eliminar utilizador.' });
    }
  }
};

module.exports = userController;
