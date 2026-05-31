require('dotenv').config();
const { Users } = require('../sequelize');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');

function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.utilizador_id,
      utilizador_id: user.utilizador_id,
      arroba: user.arroba,
      email: user.email,
      is_admin: user.is_admin
    },
    process.env.TOKEN_SECRET || 'fallback-secret-key-1234',
    { expiresIn: '8h' }
  );
}

async function passwordMatches(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) return false;
  const looksHashed = storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$') || storedPassword.startsWith('$2y$');
  if (looksHashed) {
    return bcrypt.compare(plainPassword, storedPassword);
  }
  return plainPassword === storedPassword;
}

async function run() {
  const req = {
    body: {
      username: 'joao',
      password: 'password123'
    }
  };

  try {
    const identifier = req.body.username || req.body.arroba || req.body.email;
    const password = req.body.password || req.body.pass;

    console.log('Identifier:', identifier);
    console.log('Password:', password);

    if (!identifier || !password) {
      console.log('Error: Indica username/arroba/email e password/pass.');
      return;
    }

    const normalizedIdentifier = identifier.startsWith('@') ? identifier : `@${identifier}`;
    console.log('Normalized Identifier:', normalizedIdentifier);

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
      console.log('Error: Utilizador não encontrado.');
      return;
    }

    console.log('Found user:', user.nome, 'with password:', user.pass);

    const validPassword = await passwordMatches(password, user.pass);
    if (!validPassword) {
      console.log('Error: Password incorreta.');
      return;
    }

    console.log('Password is valid.');
    
    // Let's print out TOKEN_SECRET
    console.log('TOKEN_SECRET is:', process.env.TOKEN_SECRET);

    const token = generateAccessToken(user);
    console.log('Successfully generated token:', token);
  } catch (error) {
    console.error('Error during simulated login:', error);
  }
}

run();
