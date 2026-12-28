const { z } = require('zod');

const STATUSES = ['REQUESTED', 'ACCEPTED', 'REJECTED', 'COMPLETED'];

const create = z.object({
  doctorId: z.number().int().positive().max(4294967295),
  appointmentDate: z.iso
    .datetime({
      offset: true,
      error: 'Appointment date must be an ISO date and time, for example 2030-01-15T10:30:00Z',
    })
    .transform((value) => new Date(value))
    .refine((date) => date > new Date(), 'Appointment date must be in the future'),
  reason: z.string().trim().min(3).max(500),
});

const list = z.object({
  status: z.enum(STATUSES, `Status must be one of ${STATUSES.join(', ')}`).optional(),
});

const updateStatus = z.object({
  status: z.enum(
    ['ACCEPTED', 'REJECTED', 'COMPLETED'],
    'Status must be ACCEPTED, REJECTED or COMPLETED'
  ),
});

module.exports = { create, list, updateStatus };
