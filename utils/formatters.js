function userToJSON(user) {
  if (!user) return null;
  const data = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  delete data.pass;
  delete data.avatar;
  return data;
}

function usersToJSON(users) {
  return users.map(userToJSON);
}

function isCommentContent(conteudo) {
  return typeof conteudo === 'string' && conteudo.startsWith('[comentario:');
}

function commentPrefix(tweetId) {
  return `[comentario:${tweetId}] `;
}

function cleanCommentContent(conteudo, tweetId) {
  const prefix = commentPrefix(tweetId);
  if (typeof conteudo === 'string' && conteudo.startsWith(prefix)) {
    return conteudo.substring(prefix.length);
  }
  return conteudo;
}

function uploadedFilePath(file) {
  if (!file) return undefined;
  return `/uploads/${file.filename}`;
}

module.exports = {
  userToJSON,
  usersToJSON,
  isCommentContent,
  commentPrefix,
  cleanCommentContent,
  uploadedFilePath
};
