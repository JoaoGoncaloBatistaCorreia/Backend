module.exports = (sequelize, type) => {
  return sequelize.define('utilizadortweet', {
    tweet_id: {
      type: type.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    utilizador_id: {
      type: type.INTEGER,
      allowNull: false,
      references: {
        model: 'utilizador',
        key: 'utilizador_id'
      }
    },
    conteudo: {
      type: type.STRING(280),
      allowNull: false
    },
    imagem: {
      type: type.STRING(255),
      allowNull: true
    },
    created_at: {
      type: type.DATE,
      allowNull: true,
      defaultValue: type.NOW
    }
  }, {
    tableName: 'utilizadortweet',
    timestamps: false
  });
};
