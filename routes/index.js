const express = require('express');
const router = express.Router();

router.get('/', function (req, res) {
  res.json({
    message: 'API Twitter/X Clone - Projeto Final DWBE',
    docs: '/api-docs',
    database: 'Usa a BD existente projetoBD sem sequelize.sync() e sem ALTER TABLE no código.'
  });
});

module.exports = router;
