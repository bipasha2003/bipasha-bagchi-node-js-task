const { z } = require('zod');

const create = z.object({
  title: z.string('Title is required').trim().min(1, 'Title is required').max(150),
});

module.exports = { create };
