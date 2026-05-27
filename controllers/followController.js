const { Users, Follows } = require('../sequelize');
const { usersToJSON } = require('../utils/formatters');

const followController = {
  follow: async (req, res) => {
    try {
      const seguidoId = Number(req.params.id);
      const seguidorId = Number(req.user.utilizador_id);

      if (seguidoId === seguidorId) {
        return res.status(400).json({ message: 'Não podes seguir o teu próprio utilizador.' });
      }

      const userToFollow = await Users.findByPk(seguidoId);
      if (!userToFollow) return res.status(404).json({ message: 'Utilizador a seguir não encontrado.' });

      const alreadyFollowing = await Follows.findOne({
        where: { seguido_id: seguidoId, seguidor_id: seguidorId }
      });

      if (alreadyFollowing) {
        return res.status(409).json({ message: 'Já segues este utilizador.' });
      }

      await Follows.create({ seguido_id: seguidoId, seguidor_id: seguidorId });
      return res.status(201).json({ message: 'Utilizador seguido com sucesso.' });
    } catch (error) {
      console.error('Erro ao seguir utilizador:', error);
      return res.status(500).json({ message: 'Erro interno ao seguir utilizador.' });
    }
  },

  unfollow: async (req, res) => {
    try {
      const seguidoId = Number(req.params.id);
      const seguidorId = Number(req.user.utilizador_id);

      const deleted = await Follows.destroy({
        where: { seguido_id: seguidoId, seguidor_id: seguidorId }
      });

      if (!deleted) return res.status(404).json({ message: 'Não segues esse utilizador.' });
      return res.json({ message: 'Deixaste de seguir o utilizador.' });
    } catch (error) {
      console.error('Erro ao deixar de seguir:', error);
      return res.status(500).json({ message: 'Erro interno ao deixar de seguir.' });
    }
  },

  following: async (req, res) => {
    try {
      const user = await Users.findByPk(req.params.id, {
        include: [{ model: Users, as: 'seguindo' }]
      });

      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });
      return res.json(usersToJSON(user.seguindo || []));
    } catch (error) {
      console.error('Erro ao listar seguindo:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  followers: async (req, res) => {
    try {
      const user = await Users.findByPk(req.params.id, {
        include: [{ model: Users, as: 'seguidores' }]
      });

      if (!user) return res.status(404).json({ message: 'Utilizador não encontrado.' });
      return res.json(usersToJSON(user.seguidores || []));
    } catch (error) {
      console.error('Erro ao listar seguidores:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  }
};

module.exports = followController;
