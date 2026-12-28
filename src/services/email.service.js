const nodemailer = require('nodemailer');
const { mail } = require('../config/env');

const transporter =
  mail.host &&
  nodemailer.createTransport({
    host: mail.host,
    port: mail.port,
    secure: mail.port === 465,
    ...(mail.user && { auth: { user: mail.user, pass: mail.password } }),
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000,
  });

const formatDate = (date) =>
  `${date.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'UTC' })} UTC`;

const send = async (recipient, subject, text) => {
  if (!transporter) {
    console.warn(`Email skipped, SMTP_HOST is not set: ${subject}`);
    return;
  }

  try {
    await transporter.sendMail({
      from: mail.from,
      to: { name: recipient.name, address: recipient.email },
      subject,
      text,
    });
  } catch (err) {
    console.error(`Email failed: ${subject}:`, err.message);
  }
};

const notifyAppointmentRequested = ({ patient, doctor, appointmentDate, reason }) =>
  send(
    doctor,
    'New appointment request',
    `Hello ${doctor.name},\n\n${patient.name} has requested an appointment on ${formatDate(appointmentDate)}.\nReason: ${reason}\n\nPlease log in to accept or reject it.`
  );

const notifyAppointmentAccepted = ({ patient, doctor, appointmentDate }) =>
  send(
    patient,
    'Your appointment has been accepted',
    `Hello ${patient.name},\n\n${doctor.name} has accepted your appointment on ${formatDate(appointmentDate)}.`
  );

const notifyAppointmentRejected = ({ patient, doctor, appointmentDate }) =>
  send(
    patient,
    'Your appointment has been rejected',
    `Hello ${patient.name},\n\n${doctor.name} is unable to accept your appointment on ${formatDate(appointmentDate)}.\nYou can log in to request another appointment.`
  );

module.exports = {
  notifyAppointmentRequested,
  notifyAppointmentAccepted,
  notifyAppointmentRejected,
};
