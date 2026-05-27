module.exports = (sequelize, type) => {
  return sequelize.define('utilizadorseguindo', {
    seguido_id: {
      type: type.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: {
        model: 'utilizador',
        key: 'utilizador_id'
      }
    },
    seguidor_id: {
      type: type.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: {
        model: 'utilizador',
        key: 'utilizador_id'
      }
    }
  }, {
    tableName: 'utilizadorseguindo',
    timestamps: false
  });
};
