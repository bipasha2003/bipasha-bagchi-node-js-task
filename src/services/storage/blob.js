const { Readable } = require('stream');
const { put, get, del } = require('@vercel/blob');

const save = (key, buffer, contentType) =>
  put(key, buffer, { access: 'private', contentType, addRandomSuffix: false });

const open = async (key) => {
  const result = await get(key, { access: 'private', useCache: false });
  return result?.stream ? Readable.fromWeb(result.stream) : null;
};

const remove = (key) => del(key);

module.exports = { save, open, remove };
