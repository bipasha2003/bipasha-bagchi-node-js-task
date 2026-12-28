const { z } = require('zod');

const idParam = z.object({
  id: z.coerce.number().int().positive().max(4294967295),
});

module.exports = { idParam };
