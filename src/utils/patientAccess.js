const pool = require('../config/db');
const HttpError = require('./httpError');

const doctorCanAccess = async (doctorId, patientId) => {
  const [rows] = await pool.execute(
    `SELECT 1 FROM appointments
     WHERE doctor_id = ? AND patient_id = ? AND status IN ('ACCEPTED', 'COMPLETED')
     LIMIT 1`,
    [doctorId, patientId]
  );
  return rows.length > 0;
};

const assertDoctorCanAccess = async (doctorId, patientId) => {
  if (!(await doctorCanAccess(doctorId, patientId))) {
    throw new HttpError(403, 'An accepted or completed appointment with this patient is required');
  }
};

module.exports = { doctorCanAccess, assertDoctorCanAccess };
