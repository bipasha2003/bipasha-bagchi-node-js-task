const pool = require('../config/db');
const HttpError = require('./httpError');

const assertDoctorCanAccess = async (doctorId, patientId) => {
  const [rows] = await pool.execute(
    `SELECT 1 FROM appointments
     WHERE doctor_id = ? AND patient_id = ? AND status IN ('ACCEPTED', 'COMPLETED')
     LIMIT 1`,
    [doctorId, patientId]
  );

  if (!rows.length) {
    throw new HttpError(403, 'An accepted or completed appointment with this patient is required');
  }
};

module.exports = { assertDoctorCanAccess };
