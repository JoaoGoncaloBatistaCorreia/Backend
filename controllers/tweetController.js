const { Users, Tweets, Likes, Comments } = require('../sequelize');
const { userToJSON, uploadedFilePath } = require('../utils/formatters');

function isSelfOrAdmin(req, utilizadorId) {
  return Number(req.user.utilizador_id) === Number(utilizadorId) || req.user.is_admin === true;
}

async function formatTweet(tweet, currentUserId) {
  const data = typeof tweet.toJSON === 'function' ? tweet.toJSON() : { ...tweet };
  const likesCount = await Likes.count({ where: { tweet_id: data.tweet_id } });
  const likedByMe = currentUserId
    ? await Likes.findOne({ where: { tweet_id: data.tweet_id, utilizador_id: currentUserId } })
    : null;

  if (data.autor) data.autor = userToJSON(data.autor);

  return {
    ...data,
    likes_count: likesCount,
    liked_by_me: Boolean(likedByMe)
  };
}

const tweetController = {
  index: async (req, res) => {
    try {
      const tweets = await Tweets.findAll({
        include: [{ model: Users, as: 'autor' }],
        order: [['created_at', 'DESC'], ['tweet_id', 'DESC']]
      });

      const result = await Promise.all(tweets.map(tweet => formatTweet(tweet, req.user && req.user.utilizador_id)));
      return res.json(result);
    } catch (error) {
      console.error('Erro ao listar tweets:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  show: async (req, res) => {
    try {
      const { id } = req.params;
      const tweet = await Tweets.findByPk(id, {
        include: [{ model: Users, as: 'autor' }]
      });

      if (!tweet) return res.status(404).json({ message: 'Tweet não encontrado.' });

      const formatted = await formatTweet(tweet, req.user && req.user.utilizador_id);
      const comentarios = await Comments.count({ where: { tweet_id: id } });

      return res.json({ ...formatted, comentarios_count: comentarios });
    } catch (error) {
      console.error('Erro ao obter tweet:', error);
      return res.status(500).json({ message: 'Erro interno.' });
    }
  },

  store: async (req, res) => {
    try {
      const { conteudo } = req.body;
      const imagem = uploadedFilePath(req.file) || req.body.imagem || null;

      if (!conteudo) return res.status(400).json({ message: 'O conteúdo do tweet é obrigatório.' });
      if (conteudo.length > 280) return res.status(400).json({ message: 'O tweet não pode ultrapassar 280 caracteres.' });

      const tweet = await Tweets.create({
        utilizador_id: req.user.utilizador_id,
        conteudo,
        imagem
      });

      return res.status(201).json({ message: 'Tweet criado com sucesso.', tweet });
    } catch (error) {
      console.error('Erro ao criar tweet:', error);
      return res.status(500).json({ message: 'Erro interno ao criar tweet.' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const tweet = await Tweets.findByPk(id);

      if (!tweet) {
        return res.status(404).json({ message: 'Tweet não encontrado.' });
      }

      if (!isSelfOrAdmin(req, tweet.utilizador_id)) {
        return res.status(403).json({ message: 'Só o autor ou um administrador pode editar este tweet.' });
      }

      const updates = {};
      if (req.body.conteudo !== undefined) {
        if (!req.body.conteudo) return res.status(400).json({ message: 'O conteúdo não pode ficar vazio.' });
        if (req.body.conteudo.length > 280) return res.status(400).json({ message: 'O tweet não pode ultrapassar 280 caracteres.' });
        updates.conteudo = req.body.conteudo;
      }

      const imagem = uploadedFilePath(req.file) || req.body.imagem;
      if (imagem !== undefined) updates.imagem = imagem;

      await tweet.update(updates);
      return res.json({ message: 'Tweet atualizado com sucesso.', tweet });
    } catch (error) {
      console.error('Erro ao atualizar tweet:', error);
      return res.status(500).json({ message: 'Erro interno ao atualizar tweet.' });
    }
  },

  uploadImage: async (req, res) => {
    try {
      const { id } = req.params;
      if (!req.file) return res.status(400).json({ message: 'Envia uma imagem no campo "imagem".' });

      const tweet = await Tweets.findByPk(id);
      if (!tweet) {
        return res.status(404).json({ message: 'Tweet não encontrado.' });
      }

      if (!isSelfOrAdmin(req, tweet.utilizador_id)) {
        return res.status(403).json({ message: 'Só o autor ou um administrador pode alterar a imagem.' });
      }

      tweet.imagem = uploadedFilePath(req.file);
      await tweet.save();

      return res.json({ message: 'Imagem adicionada ao tweet.', tweet });
    } catch (error) {
      console.error('Erro ao enviar imagem:', error);
      return res.status(500).json({ message: 'Erro interno no upload da imagem.' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const tweet = await Tweets.findByPk(id);

      if (!tweet) {
        return res.status(404).json({ message: 'Tweet não encontrado.' });
      }

      if (!isSelfOrAdmin(req, tweet.utilizador_id)) {
        return res.status(403).json({ message: 'Só o autor ou um administrador pode apagar este tweet.' });
      }

      await Likes.destroy({ where: { tweet_id: id } });
      await Comments.destroy({ where: { tweet_id: id } });
      await tweet.destroy();

      return res.json({ message: 'Tweet eliminado com sucesso.' });
    } catch (error) {
      console.error('Erro ao eliminar tweet:', error);
      return res.status(500).json({ message: 'Erro interno ao eliminar tweet.' });
    }
  }
};

module.exports = tweetController;
