require('dotenv').config();
const { sequelize, Users } = require('../sequelize');

async function main() {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully.');
    
    const users = await Users.findAll();
    console.log('Users in database:');
    users.forEach(u => {
      console.log({
        utilizador_id: u.utilizador_id,
        arroba: u.arroba,
        nome: u.nome,
        email: u.email,
        pass: u.pass,
        is_admin: u.is_admin
      });
    });
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await sequelize.close();
  }
}

main();
