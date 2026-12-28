const mysql = require('mysql2/promise');
const { db } = require('./env');

const pool = mysql.createPool({
  ...db,
  connectionLimit: 10,
  maxIdle: 2,
  idleTimeout: 10000,
});

pool.on('connection', (connection) => connection.query("SET time_zone = '+00:00'"));

module.exports = pool;
