const { randomUUID } = require('crypto');
const { pipeline } = require('stream/promises');
const pool = require('../config/db');
const storage = require('../services/storage.service');
const HttpError = require('../utils/httpError');
const { doctorCanAccess, assertDoctorCanAccess } = require('../utils/patientAccess');
const transaction = require('../utils/transaction');

const SELECT_REPORT = `
  SELECT id, title, original_name AS fileName, mime_type AS mimeType,
         size_bytes AS sizeBytes, created_at AS createdAt
  FROM reports`;

const findByPatient = async (patientId) => {
  const [reports] = await pool.execute(`${SELECT_REPORT} WHERE patient_id = ? ORDER BY id DESC`, [
    patientId,
  ]);
  return reports;
};

const create = async (req, res) => {
  const { buffer, originalName, extension, mime, size } = req.report;
  const key = `${req.user.id}/${randomUUID()}${extension}`;
  await storage.save(key, buffer, mime);

  let result;
  try {
    [result] = await pool.execute(
      `INSERT INTO reports (patient_id, title, original_name, storage_key, mime_type, size_bytes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, req.valid.body.title, originalName, key, mime, size]
    );
  } catch (err) {
    await storage.remove(key).catch((error) => console.error('Cleanup failed:', error.message));
    throw err;
  }

  const [[report]] = await pool.execute(`${SELECT_REPORT} WHERE id = ?`, [result.insertId]);
  res.status(201).json({ report });
};

const listOwn = async (req, res) => {
  res.json({ reports: await findByPatient(req.user.id) });
};

const listForPatient = async (req, res) => {
  const { id } = req.valid.params;
  await assertDoctorCanAccess(req.user.id, id);
  res.json({ reports: await findByPatient(id) });
};

const canDownload = (user, report) =>
  user.role === 'DOCTOR'
    ? doctorCanAccess(user.id, report.patient_id)
    : report.patient_id === user.id;

const download = async (req, res) => {
  const [[report]] = await pool.execute(
    'SELECT patient_id, original_name, storage_key, mime_type, size_bytes FROM reports WHERE id = ?',
    [req.valid.params.id]
  );
  if (!report || !(await canDownload(req.user, report))) {
    throw new HttpError(404, 'Report not found');
  }

  const stream = await storage.open(report.storage_key);
  if (!stream) throw new HttpError(404, 'Report file not found');

  res.attachment(report.original_name);
  res.set({
    'Content-Type': report.mime_type,
    'Content-Length': String(report.size_bytes),
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });

  try {
    await pipeline(stream, res);
  } catch (err) {
    if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') throw err;
  }
};

const remove = async (req, res) => {
  const { id } = req.valid.params;

  await transaction(async (connection) => {
    const [[report]] = await connection.execute(
      'SELECT storage_key FROM reports WHERE id = ? AND patient_id = ? FOR UPDATE',
      [id, req.user.id]
    );
    if (!report) throw new HttpError(404, 'Report not found');

    await connection.execute('DELETE FROM reports WHERE id = ?', [id]);
    await storage.remove(report.storage_key);
  });

  res.status(204).end();
};

module.exports = { create, listOwn, listForPatient, download, remove };
