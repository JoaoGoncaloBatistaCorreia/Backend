module.exports = (sequelize, type) => {
  return sequelize.define('utilizadorcomentario', {
    comentario_id: {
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
    tweet_id: {
      type: type.INTEGER,
      allowNull: false,
      references: {
        model: 'utilizadortweet',
        key: 'tweet_id'
      }
    },
    conteudo: {
      type: type.STRING(280),
      allowNull: false
    },
    created_at: {
      type: type.DATE,
      allowNull: true,
      defaultValue: type.NOW
    }
  }, {
    tableName: 'utilizadorcomentario',
    timestamps: false
  });
};
