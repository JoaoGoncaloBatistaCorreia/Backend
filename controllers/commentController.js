const { Users, Tweets, Comments } = require('../sequelize');
const { userToJSON } = require('../utils/formatters');

function isSelfOrAdmin(req, utilizadorId) {
  return Number(req.user.utilizador_id) === Number(utilizadorId) || req.user.is_admin === true;
}

function formatComment(comment) {
  const data = typeof comment.toJSON === 'function' ? comment.toJSON() : { ...comment };
  if (data.autor) data.autor = userToJSON(data.autor);

  return {
    comentario_id: data.comentario_id,
    tweet_id: data.tweet_id,
    utilizador_id: data.utilizador_id,
    conteudo: data.conteudo,
    created_at: data.created_at,
    autor: data.autor
  };
}

const commentController = {
  index: async (req, res) => {
    try {
      const tweetId = Number(req.params.id);
      const tweet = await Tweets.findByPk(tweetId);

      if (!tweet) {
        return res.status(404).json({ message: 'Tweet original não encontrado.' });
      }

      const comments = await Comments.findAll({
        where: { tweet_id: tweetId },
        include: [{ model: Users, as: 'autor' }],
        order: [['created_at', 'DESC'], ['comentario_id', 'DESC']]
      });

      return res.json(comments.map(formatComment));
    } catch (error) {
      console.error('Erro ao listar comentários:', error);
      return res.status(500).json({ message: 'Erro interno ao listar comentários.' });
    }
  },

  store: async (req, res) => {
    try {
      const tweetId = Number(req.params.id);
      const { conteudo } = req.body;
      const tweet = await Tweets.findByPk(tweetId);

      if (!tweet) {
        return res.status(404).json({ message: 'Tweet original não encontrado.' });
      }

      if (!conteudo) return res.status(400).json({ message: 'O comentário é obrigatório.' });
      if (conteudo.length > 280) return res.status(400).json({ message: 'O comentário não pode ultrapassar 280 caracteres.' });

      const comment = await Comments.create({
        utilizador_id: req.user.utilizador_id,
        tweet_id: tweetId,
        conteudo
      });

      const createdComment = await Comments.findByPk(comment.comentario_id, {
        include: [{ model: Users, as: 'autor' }]
      });

      return res.status(201).json({
        message: 'Comentário criado com sucesso.',
        comentario: formatComment(createdComment || comment)
      });
    } catch (error) {
      console.error('Erro ao criar comentário:', error);
      return res.status(500).json({ message: 'Erro interno ao criar comentário.' });
    }
  },

  update: async (req, res) => {
    try {
      const { commentId } = req.params;
      const { conteudo } = req.body;
      const comment = await Comments.findByPk(commentId, {
        include: [{ model: Users, as: 'autor' }]
      });

      if (!comment) {
        return res.status(404).json({ message: 'Comentário não encontrado.' });
      }

      if (!isSelfOrAdmin(req, comment.utilizador_id)) {
        return res.status(403).json({ message: 'Só o autor ou um administrador pode editar este comentário.' });
      }

      if (!conteudo) return res.status(400).json({ message: 'O comentário não pode ficar vazio.' });
      if (conteudo.length > 280) return res.status(400).json({ message: 'O comentário não pode ultrapassar 280 caracteres.' });

      await comment.update({ conteudo });
      return res.json({ message: 'Comentário atualizado.', comentario: formatComment(comment) });
    } catch (error) {
      console.error('Erro ao atualizar comentário:', error);
      return res.status(500).json({ message: 'Erro interno ao atualizar comentário.' });
    }
  },

  delete: async (req, res) => {
    try {
      const { commentId } = req.params;
      const comment = await Comments.findByPk(commentId);

      if (!comment) {
        return res.status(404).json({ message: 'Comentário não encontrado.' });
      }

      if (!isSelfOrAdmin(req, comment.utilizador_id)) {
        return res.status(403).json({ message: 'Só o autor ou um administrador pode apagar este comentário.' });
      }

      await comment.destroy();
      return res.json({ message: 'Comentário eliminado.' });
    } catch (error) {
      console.error('Erro ao eliminar comentário:', error);
      return res.status(500).json({ message: 'Erro interno ao eliminar comentário.' });
    }
  }
};

module.exports = commentController;
