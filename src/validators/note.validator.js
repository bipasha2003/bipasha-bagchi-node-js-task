const { z } = require('zod');

const create = z.object({
  content: z.string().trim().min(1, 'Note content is required').max(5000),
});

module.exports = { create };
