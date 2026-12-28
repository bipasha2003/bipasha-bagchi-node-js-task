const pool = require('../config/db');

const search = async (req, res) => {
  const specialization = (req.valid.query.specialization || '').replace(/[\\%_]/g, '\\$&');

  const [doctors] = await pool.execute(
    `SELECT u.id, u.name, d.specialization
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     WHERE LOWER(d.specialization) LIKE LOWER(?)
     ORDER BY u.name, u.id`,
    [`%${specialization}%`]
  );

  res.json({ doctors });
};

module.exports = { search };
