const pool = require('../config/db');
const emails = require('../services/email.service');
const HttpError = require('../utils/httpError');
const transaction = require('../utils/transaction');

const TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
};

const NOTIFICATIONS = {
  ACCEPTED: emails.notifyAppointmentAccepted,
  REJECTED: emails.notifyAppointmentRejected,
};

const SELECT_APPOINTMENT = `
  SELECT a.id, a.appointment_date, a.reason, a.status, a.created_at, a.updated_at,
         p.id AS patient_id, p.name AS patient_name, p.email AS patient_email,
         d.id AS doctor_id, d.name AS doctor_name, d.email AS doctor_email,
         doc.specialization
  FROM appointments a
  JOIN users p ON p.id = a.patient_id
  JOIN users d ON d.id = a.doctor_id
  JOIN doctors doc ON doc.user_id = a.doctor_id`;

const toResponse = (row) => ({
  id: row.id,
  appointmentDate: row.appointment_date,
  reason: row.reason,
  status: row.status,
  patient: { id: row.patient_id, name: row.patient_name },
  doctor: { id: row.doctor_id, name: row.doctor_name, specialization: row.specialization },
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toEmail = (row) => ({
  patient: { name: row.patient_name, email: row.patient_email },
  doctor: { name: row.doctor_name, email: row.doctor_email },
  appointmentDate: row.appointment_date,
  reason: row.reason,
});

const findById = async (id) => {
  const [[row]] = await pool.execute(`${SELECT_APPOINTMENT} WHERE a.id = ?`, [id]);
  return row;
};

const create = async (req, res) => {
  const { doctorId, appointmentDate, reason } = req.valid.body;

  const [doctors] = await pool.execute('SELECT 1 FROM doctors WHERE user_id = ?', [doctorId]);
  if (!doctors.length) throw new HttpError(404, 'Doctor not found');

  const [result] = await pool.execute(
    'INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason) VALUES (?, ?, ?, ?)',
    [req.user.id, doctorId, appointmentDate, reason]
  );

  const appointment = await findById(result.insertId);
  await emails.notifyAppointmentRequested(toEmail(appointment));
  res.status(201).json({ appointment: toResponse(appointment) });
};

const list = async (req, res) => {
  const { status } = req.valid.query;
  const owner = req.user.role === 'DOCTOR' ? 'a.doctor_id' : 'a.patient_id';

  const [rows] = await pool.execute(
    `${SELECT_APPOINTMENT}
     WHERE ${owner} = ? ${status ? 'AND a.status = ?' : ''}
     ORDER BY a.appointment_date DESC, a.id DESC`,
    status ? [req.user.id, status] : [req.user.id]
  );

  res.json({ appointments: rows.map(toResponse) });
};

const updateStatus = async (req, res) => {
  const { id } = req.valid.params;
  const { status } = req.valid.body;

  await transaction(async (connection) => {
    const [[current]] = await connection.execute(
      'SELECT status FROM appointments WHERE id = ? AND doctor_id = ? FOR UPDATE',
      [id, req.user.id]
    );
    if (!current) throw new HttpError(404, 'Appointment not found');

    if (!TRANSITIONS[current.status].includes(status)) {
      throw new HttpError(409, `Cannot change status from ${current.status} to ${status}`);
    }

    if (status === 'COMPLETED') {
      const [notes] = await connection.execute(
        'SELECT 1 FROM notes WHERE appointment_id = ? LIMIT 1',
        [id]
      );
      if (!notes.length) {
        throw new HttpError(409, 'Add a note before completing the appointment');
      }
    }

    await connection.execute('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);
  });

  const appointment = await findById(id);
  await NOTIFICATIONS[status]?.(toEmail(appointment));
  res.json({ appointment: toResponse(appointment) });
};

module.exports = { create, list, updateStatus };
