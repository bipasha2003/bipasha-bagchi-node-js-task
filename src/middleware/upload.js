const path = require('path');
const multer = require('multer');
const HttpError = require('../utils/httpError');

const MAX_SIZE = 5 * 1024 * 1024;

const TYPES = {
  '.pdf': { mime: 'application/pdf', signature: Buffer.from('%PDF-') },
  '.jpg': { mime: 'image/jpeg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
  '.jpeg': { mime: 'image/jpeg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
  '.png': {
    mime: 'image/png',
    signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
};

const MESSAGES = {
  LIMIT_FILE_SIZE: 'File must not be larger than 5 MB',
  LIMIT_FILE_COUNT: 'Upload one file at a time',
  LIMIT_UNEXPECTED_FILE: 'Upload one file in the "file" field',
};

const extensionOf = (file) => path.extname(file.originalname).toLowerCase();

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1, fields: 5, fieldSize: 10 * 1024 },
  fileFilter: (req, file, done) => {
    const allowed = Object.hasOwn(TYPES, extensionOf(file));
    done(allowed ? null : new HttpError(400, 'Only PDF, JPG, JPEG and PNG files are allowed'), allowed);
  },
}).single('file');

module.exports = (req, res, next) => {
  parse(req, res, (err) => {
    if (err instanceof HttpError) return next(err);
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return next(new HttpError(status, MESSAGES[err.code] || 'Invalid file upload'));
    }
    if (!req.file) return next(new HttpError(400, 'A report file is required'));

    const extension = extensionOf(req.file);
    const { mime, signature } = TYPES[extension];
    if (!req.file.buffer.subarray(0, signature.length).equals(signature)) {
      return next(new HttpError(400, 'File content does not match its extension'));
    }

    req.report = {
      buffer: req.file.buffer,
      originalName: Buffer.from(req.file.originalname, 'latin1').toString('utf8').slice(-255),
      extension,
      mime,
      size: req.file.size,
    };
    next();
  });
};
