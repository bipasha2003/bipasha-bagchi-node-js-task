const HttpError = require('../utils/httpError');

module.exports = (schemas) => (req, res, next) => {
  const errors = [];
  req.valid = {};

  for (const [source, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[source] ?? {});
    if (result.success) {
      req.valid[source] = result.data;
    } else {
      errors.push(
        ...result.error.issues.map((issue) => ({
          field: issue.path.join('.') || source,
          message: issue.message,
        }))
      );
    }
  }

  next(errors.length ? new HttpError(400, 'Validation failed', errors) : undefined);
};
