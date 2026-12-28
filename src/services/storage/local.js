const fs = require('fs');
const path = require('path');
const { uploadDir } = require('../../config/env');

const resolve = (key) => path.join(uploadDir, key);

const save = async (key, buffer) => {
  const file = resolve(key);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, buffer, { flag: 'wx' });
};

const open = async (key) => {
  try {
    const handle = await fs.promises.open(resolve(key));
    return handle.createReadStream();
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
};

const remove = (key) => fs.promises.rm(resolve(key), { force: true });

module.exports = { save, open, remove };
