const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { jwt: config } = require('../config/env');
const HttpError = require('../utils/httpError');
const transaction = require('../utils/transaction');

const SALT_ROUNDS = 10;
const placeholderHash = bcrypt.hashSync('placeholder', SALT_ROUNDS);

const signToken = (user) =>
  jwt.sign({ role: user.role }, config.secret, {
    subject: String(user.id),
    expiresIn: config.expiresIn,
  });

const register = async (req, res) => {
  const { name, email, password, role, specialization } = req.valid.body;
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const id = await transaction(async (connection) => {
      const [result] = await connection.execute(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [name, email, passwordHash, role]
      );

      if (role === 'DOCTOR') {
        await connection.execute('INSERT INTO doctors (user_id, specialization) VALUES (?, ?)', [
          result.insertId,
          specialization,
        ]);
      } else {
        await connection.execute('INSERT INTO patients (user_id) VALUES (?)', [result.insertId]);
      }

      return result.insertId;
    });

    const user = { id, name, email, role, ...(specialization && { specialization }) };
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Email is already registered');
    throw err;
  }
};

const login = async (req, res) => {
  const { email, password } = req.valid.body;

  const [[user]] = await pool.execute(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = ?',
    [email]
  );

  const matches = await bcrypt.compare(password, user ? user.password_hash : placeholderHash);
  if (!user || !matches) throw new HttpError(401, 'Invalid email or password');

  const { password_hash, ...profile } = user;
  res.json({ token: signToken(user), user: profile });
};

module.exports = { register, login };
