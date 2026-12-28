const { z } = require('zod');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const updateProfile = z
  .object({
    dateOfBirth: z.iso
      .date('Date of birth must be a valid date in YYYY-MM-DD format')
      .refine(
        (value) => value >= '1900-01-01' && value <= new Date().toISOString().slice(0, 10),
        'Date of birth must be between 1900-01-01 and today'
      )
      .nullable(),
    bloodGroup: z
      .enum(BLOOD_GROUPS, `Blood group must be one of ${BLOOD_GROUPS.join(', ')}`)
      .nullable(),
    allergies: z.string().trim().max(1000).nullable(),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

module.exports = { updateProfile };
