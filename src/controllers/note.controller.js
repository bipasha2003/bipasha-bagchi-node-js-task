const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const findOwnAppointment = async (appointmentId, user) => {
  const owner = user.role === 'DOCTOR' ? 'doctor_id' : 'patient_id';
  const [[appointment]] = await pool.execute(
    `SELECT id, status FROM appointments WHERE id = ? AND ${owner} = ?`,
    [appointmentId, user.id]
  );

  if (!appointment) throw new HttpError(404, 'Appointment not found');
  return appointment;
};

const create = async (req, res) => {
  const { id, status } = await findOwnAppointment(req.valid.params.id, req.user);

  if (!['ACCEPTED', 'COMPLETED'].includes(status)) {
    throw new HttpError(409, 'Notes can only be added to accepted or completed appointments');
  }

  const [result] = await pool.execute('INSERT INTO notes (appointment_id, content) VALUES (?, ?)', [
    id,
    req.valid.body.content,
  ]);

  const [[note]] = await pool.execute(
    'SELECT id, appointment_id AS appointmentId, content, created_at AS createdAt FROM notes WHERE id = ?',
    [result.insertId]
  );
  res.status(201).json({ note });
};

const list = async (req, res) => {
  const { id } = await findOwnAppointment(req.valid.params.id, req.user);

  const [notes] = await pool.execute(
    `SELECT id, appointment_id AS appointmentId, content, created_at AS createdAt
     FROM notes
     WHERE appointment_id = ?
     ORDER BY id`,
    [id]
  );
  res.json({ notes });
};

module.exports = { create, list };
