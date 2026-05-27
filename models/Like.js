module.exports = (sequelize, type) => {
  return sequelize.define('utilizadorlikes', {
    utilizador_id: {
      type: type.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: {
        model: 'utilizador',
        key: 'utilizador_id'
      }
    },
    tweet_id: {
      type: type.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: {
        model: 'utilizadortweet',
        key: 'tweet_id'
      }
    },
    data_like: {
      type: type.DATE,
      allowNull: true,
      defaultValue: type.NOW
    }
  }, {
    tableName: 'utilizadorlikes',
    timestamps: false
  });
};
