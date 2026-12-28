const { z } = require('zod');

const search = z.object({
  specialization: z.string().trim().max(100).optional(),
});

module.exports = { search };
