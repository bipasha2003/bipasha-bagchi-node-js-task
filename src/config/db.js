const mysql = require('mysql2/promise');
const { db } = require('./env');

const pool = mysql.createPool({ ...db, connectionLimit: 10 });

pool.on('connection', (connection) => connection.query("SET time_zone = '+00:00'"));

module.exports = pool;
