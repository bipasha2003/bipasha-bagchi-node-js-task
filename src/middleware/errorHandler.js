const HttpError = require('../utils/httpError');

const notFound = (req, res, next) => {
  next(new HttpError(404, `Route not found: ${req.method} ${req.path}`));
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    message: status >= 500 ? 'Internal server error' : err.message,
    ...(err.details && { errors: err.details }),
  });
};

module.exports = { notFound, errorHandler };
