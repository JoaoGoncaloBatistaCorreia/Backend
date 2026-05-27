const jwt = require('jsonwebtoken');

function authenticateTokenFromHeaders(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const token = authHeader && authHeader.split(' ')[0] === 'Bearer'
    ? authHeader.split(' ')[1]
    : null;

  if (!token) return res.status(401).json({ message: 'Token em falta.' });

  jwt.verify(token, process.env.TOKEN_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token inválido ou expirado.' });
    req.user = user;
    next();
  });
}

function authenticateTokenFromSession(req, res, next) {
  const token = req.session && req.session.token;
  if (!token) return res.status(401).json({ message: 'Token em falta.' });

  jwt.verify(token, process.env.TOKEN_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token inválido ou expirado.' });
    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.is_admin !== true) {
    return res.status(403).json({ message: 'Acesso reservado a administradores.' });
  }
  next();
}

module.exports = {
  authenticateTokenFromHeaders,
  authenticateTokenFromSession,
  requireAdmin
};
