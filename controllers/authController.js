const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { Users } = require('../sequelize');
const { userToJSON } = require('../utils/formatters');

function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.utilizador_id,
      utilizador_id: user.utilizador_id,
      arroba: user.arroba,
      email: user.email,
      is_admin: user.is_admin
    },
    process.env.TOKEN_SECRET,
    { expiresIn: '8h' }
  );
}

function normalizeArroba(arroba) {
  if (!arroba) return arroba;
  return arroba.startsWith('@') ? arroba : `@${arroba}`;
}

async function passwordMatches(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) return false;

  const looksHashed = storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$') || storedPassword.startsWith('$2y$');
  if (looksHashed) {
    return bcrypt.compare(plainPassword, storedPassword);
  }

  // A tua BD de teste tem passwords em texto simples.
  // Mantive compatibilidade para esses utilizadores antigos sem alterar a BD.
  return plainPassword === storedPassword;
}

const authController = {
  signup: async (req, res) => {
    try {
      const { nome, datanasc, email, phone, bio } = req.body;
      const arroba = normalizeArroba(req.body.arroba || req.body.username);
      const password = req.body.password || req.body.pass;

      if (!arroba || !nome || !datanasc || !email || !password || !phone) {
        return res.status(400).json({
          message: 'Campos obrigatórios: arroba/username, nome, datanasc, email, password/pass e phone.'
        });
      }

      if (arroba.length > 15) {
        return res.status(400).json({ message: 'O arroba não pode ter mais de 15 caracteres.' });
      }

      const existingUser = await Users.findOne({
        where: {
          [Op.or]: [{ email }, { arroba }]
        }
      });

      if (existingUser) {
        return res.status(409).json({ message: 'Já existe um utilizador com esse email ou arroba.' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await Users.create({
        arroba,
        nome,
        datanasc,
        email,
        pass: hashedPassword,
        is_admin: false,
        phone,
        bio: bio || null,
        avatar: null
      });

      const token = generateAccessToken(user);
      return res.status(201).json({
        message: 'Utilizador registado com sucesso.',
        token,
        user: userToJSON(user)
      });
    } catch (error) {
      console.error('Erro no signup:', error);
      return res.status(500).json({ message: 'Erro interno no registo.' });
    }
  },

  login: async (req, res) => {
    try {
      const identifier = req.body.username || req.body.arroba || req.body.email;
      const password = req.body.password || req.body.pass;

      if (!identifier || !password) {
        return res.status(400).json({ message: 'Indica username/arroba/email e password/pass.' });
      }

      const normalizedIdentifier = identifier.startsWith('@') ? identifier : `@${identifier}`;
      const user = await Users.findOne({
        where: {
          [Op.or]: [
            { arroba: identifier },
            { arroba: normalizedIdentifier },
            { email: identifier }
          ]
        }
      });

      if (!user) {
        return res.status(401).json({ message: 'Utilizador não encontrado.' });
      }

      const validPassword = await passwordMatches(password, user.pass);
      if (!validPassword) {
        return res.status(401).json({ message: 'Password incorreta.' });
      }

      const token = generateAccessToken(user);
      return res.json({
        message: 'Login efetuado com sucesso.',
        token,
        user: userToJSON(user)
      });
    } catch (error) {
      console.error('Erro no login:', error);
      return res.status(500).json({ message: 'Erro interno no login.' });
    }
  },

  logout: async (req, res) => {
    // Com JWT, o logout no servidor é feito no cliente removendo o token.
    return res.json({ message: 'Logout efetuado. Remove o token no cliente.' });
  }
};

module.exports = authController;
