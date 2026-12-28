const pool = require('../config/db');
const { assertDoctorCanAccess } = require('../utils/patientAccess');

const COLUMNS = {
  dateOfBirth: 'date_of_birth',
  bloodGroup: 'blood_group',
  allergies: 'allergies',
};

const findProfile = async (patientId) => {
  const [[patient]] = await pool.execute(
    `SELECT u.id, u.name, u.email, p.date_of_birth AS dateOfBirth,
            p.blood_group AS bloodGroup, p.allergies
     FROM patients p
     JOIN users u ON u.id = p.user_id
     WHERE p.user_id = ?`,
    [patientId]
  );
  return patient;
};

const getOwnProfile = async (req, res) => {
  res.json({ patient: await findProfile(req.user.id) });
};

const updateOwnProfile = async (req, res) => {
  const fields = Object.entries(req.valid.body);

  await pool.execute(
    `UPDATE patients SET ${fields.map(([key]) => `${COLUMNS[key]} = ?`).join(', ')} WHERE user_id = ?`,
    [...fields.map(([, value]) => value), req.user.id]
  );

  res.json({ patient: await findProfile(req.user.id) });
};

const getPatientProfile = async (req, res) => {
  const { id } = req.valid.params;
  await assertDoctorCanAccess(req.user.id, id);
  res.json({ patient: await findProfile(id) });
};

module.exports = { getOwnProfile, updateOwnProfile, getPatientProfile };
