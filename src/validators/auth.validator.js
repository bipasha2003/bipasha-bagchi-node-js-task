const { z } = require('zod');

const email = z.string().trim().toLowerCase().pipe(z.email('Invalid email address').max(255));

const account = {
  name: z.string().trim().min(2).max(100),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password must be at most 72 bytes'),
};

const register = z.discriminatedUnion(
  'role',
  [
    z.object({ role: z.literal('PATIENT'), ...account }),
    z.object({
      role: z.literal('DOCTOR'),
      ...account,
      specialization: z.string().trim().min(2).max(100),
    }),
  ],
  { error: 'Role must be PATIENT or DOCTOR' }
);

const login = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

module.exports = { register, login };
