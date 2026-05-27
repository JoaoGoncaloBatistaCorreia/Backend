module.exports = (sequelize, type) => {
  return sequelize.define('utilizador', {
    utilizador_id: {
      type: type.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    arroba: {
      type: type.STRING(15),
      allowNull: false,
      unique: true
    },
    nome: {
      type: type.STRING(35),
      allowNull: false
    },
    datanasc: {
      type: type.DATEONLY,
      allowNull: false
    },
    email: {
      type: type.STRING(100),
      allowNull: false,
      unique: true
    },
    pass: {
      type: type.STRING(100),
      allowNull: false
    },
    is_admin: {
      type: type.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    phone: {
      type: type.BIGINT,
      allowNull: false
    },
    bio: {
      type: type.STRING(500),
      allowNull: true
    },
    avatar: {
      type: type.BLOB('long'),
      allowNull: true
    }
  }, {
    tableName: 'utilizador',
    timestamps: false
  });
};
