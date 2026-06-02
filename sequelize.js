const Sequelize = require('sequelize');

const UserModel = require('./models/User');
const TweetModel = require('./models/Tweet');
const FollowModel = require('./models/Follow');
const LikeModel = require('./models/Like');
const CommentModel = require('./models/Comment');

const sequelize = new Sequelize(
  process.env.DB_SCHEMA,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    dialect: 'mysql',
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    define: {
      freezeTableName: true
    }
  }
);

const Users = UserModel(sequelize, Sequelize);
const Tweets = TweetModel(sequelize, Sequelize);
const Follows = FollowModel(sequelize, Sequelize);
const Likes = LikeModel(sequelize, Sequelize);
const Comments = CommentModel(sequelize, Sequelize);

Users.hasMany(Tweets, {
  foreignKey: 'utilizador_id',
  as: 'tweets',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
Tweets.belongsTo(Users, {
  foreignKey: 'utilizador_id',
  as: 'autor'
});

Users.belongsToMany(Users, {
  through: Follows,
  as: 'seguindo',
  foreignKey: 'seguidor_id',
  otherKey: 'seguido_id'
});
Users.belongsToMany(Users, {
  through: Follows,
  as: 'seguidores',
  foreignKey: 'seguido_id',
  otherKey: 'seguidor_id'
});

Users.hasMany(Likes, { foreignKey: 'utilizador_id', as: 'likes' });
Likes.belongsTo(Users, { foreignKey: 'utilizador_id', as: 'utilizador' });

Tweets.hasMany(Likes, { foreignKey: 'tweet_id', as: 'likes' });
Likes.belongsTo(Tweets, { foreignKey: 'tweet_id', as: 'tweet' });

Users.hasMany(Comments, {
  foreignKey: 'utilizador_id',
  as: 'comentarios',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
Comments.belongsTo(Users, {
  foreignKey: 'utilizador_id',
  as: 'autor'
});

Tweets.hasMany(Comments, {
  foreignKey: 'tweet_id',
  as: 'comentarios',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
Comments.belongsTo(Tweets, {
  foreignKey: 'tweet_id',
  as: 'tweet'
});

sequelize.authenticate()
  .then(() => console.log('Ligação à base de dados estabelecida.'))
  .catch(err => console.error('Erro ao ligar à base de dados:', err));

module.exports = {
  sequelize,
  Sequelize,
  Users,
  Tweets,
  Follows,
  Likes,
  Comments
};
