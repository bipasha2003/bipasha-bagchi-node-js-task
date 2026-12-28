# Clinic Management API

A REST API for a clinic. Patients manage their health profile, request appointments and upload medical reports. Doctors handle appointment requests, write notes and view patient data once they have an accepted appointment.

**Built with:** Node.js, Express, MySQL, Multer, JWT and Nodemailer

## Run with Docker

You need Docker with Docker Compose.

```bash
git clone https://github.com/bipasha2003/bipasha-bagchi-node-js-task.git
cd bipasha-bagchi-node-js-task
docker compose up --build
```

This starts the API and MySQL, creates the tables, and starts a local inbox that catches every email.

| Service | URL |
|---|---|
| API | http://localhost:3000/api |
| Health check | http://localhost:3000/api/health |
| Email inbox | http://localhost:8035 |

If a port is in use, choose another one: `PORT=4000 MAIL_UI_PORT=9000 docker compose up --build`

Stop with `docker compose down`. Add `-v` to delete the data too.

## Run without Docker

You need Node.js 20 or later and MySQL 8.

**1. Install the packages**

```bash
npm install
cp .env.example .env
```

**2. Create the database**

Run this in MySQL as an admin user, with your own password:

```sql
CREATE DATABASE clinic;
CREATE USER 'clinic'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON clinic.* TO 'clinic'@'localhost';
```

**3. Edit `.env`**

Set `DB_PASSWORD` to that password and `JWT_SECRET` to a random string of at least 32 characters. You can generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**4. Create the tables**

```bash
npm run migrate
```

Or import the schema file instead. Use only one of the two:

```bash
mysql -u clinic -p clinic < database/schema.sql
```

**5. Start the server**

```bash
npm start
```

The API runs at http://localhost:3000/api.

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `DB_HOST`, `DB_USER`, `DB_NAME` | MySQL connection | Required |
| `DB_PORT` | MySQL port | `3306` |
| `DB_PASSWORD` | MySQL password | Empty |
| `DB_SSL` | Set to `true` for a remote database, so the connection uses TLS | `false` |
| `JWT_SECRET` | Signs login tokens, at least 32 characters | Required |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `SMTP_HOST` | Mail server. Emails are skipped when empty | Empty |
| `SMTP_PORT` | Mail server port | `587` |
| `SMTP_USER`, `SMTP_PASSWORD` | Mail server login | Empty |
| `MAIL_FROM` | Sender of the emails | `Clinic <no-reply@clinic.local>` |
| `UPLOAD_DIR` | Folder for uploaded reports | `uploads` |
| `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID` | Stores reports in Vercel Blob instead of `UPLOAD_DIR`. Vercel sets these when a Blob store is connected | Empty |

## Deploy to Vercel

Vercel runs the API, a hosted MySQL-compatible database such as TiDB Cloud holds the data, and a private Vercel Blob store holds the reports.

1. Create the database, then save its `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `DB_SSL=true`, along with a new `JWT_SECRET`, in a file named `.env.production`. Git ignores this file.
2. Create the tables:

   ```bash
   node --env-file=.env.production scripts/migrate.js
   ```

3. Import this repository in Vercel and add the same variables and the `SMTP_*` and `MAIL_FROM` values in the project settings.
4. Create a **private** Blob store in the project's Storage tab and connect it to the project.
5. Redeploy so that the new settings are used.

[vercel.json](vercel.json) runs the API in Singapore. Change `regions` to match the region of your database.

**File size on Vercel:** Vercel rejects requests over 4.5 MB on its free plan, so reports between about 4.5 MB and 5 MB only work with Docker or a regular server.

## API

All paths start with `/api`. Except for register, login and health, every request needs the header `Authorization: Bearer <token>`.

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/health` | Anyone | Check the server and database |
| POST | `/auth/register` | Anyone | Register as a patient or doctor |
| POST | `/auth/login` | Anyone | Log in and get a token |
| GET | `/doctors?specialization=` | Any user | Search doctors |
| GET, PUT | `/patients/me` | Patient | View or update own profile |
| GET | `/patients/:id` | Doctor* | View a patient's profile |
| GET | `/patients/:id/reports` | Doctor* | List a patient's reports |
| POST | `/appointments` | Patient | Request an appointment |
| GET | `/appointments?status=` | Any user | List own appointments |
| PATCH | `/appointments/:id/status` | Assigned doctor | Accept, reject or complete |
| POST | `/appointments/:id/notes` | Assigned doctor | Add a note |
| GET | `/appointments/:id/notes` | Its patient and doctor | Read notes |
| POST, GET | `/reports` | Patient | Upload a report or list own reports |
| GET | `/reports/:id/download` | Patient, Doctor* | Download a report |
| DELETE | `/reports/:id` | Patient | Delete a report and its file |

\* Needs an ACCEPTED or COMPLETED appointment with the patient.

- **Swagger:** open [swagger.yaml](swagger.yaml) in [Swagger Editor](https://editor.swagger.io) for every request and response.
- **Postman:** import [the collection](postman/clinic-api.postman_collection.json) and run the folders from top to bottom. Tokens and IDs are saved automatically. For "Upload report", select [sample-report.pdf](postman/sample-report.pdf) or your own file.

## Rules

- Appointments move from `REQUESTED` to `ACCEPTED` or `REJECTED`, and from `ACCEPTED` to `COMPLETED`.
- An appointment needs at least one doctor note before it can be completed.
- Notes can be added to accepted and completed appointments. They cannot be edited or deleted.
- The status is saved before the email is sent, so a failed email never undoes it.
- Reports must be PDF, JPG, JPEG or PNG, up to 5 MB, with a title. The file content is checked as well as the extension.

## Project structure

```
database/      Migrations and schema.sql
postman/       Postman collection and sample report
scripts/       Migration runner
src/
  config/      Environment and database connection
  controllers/ Request handling
  middleware/  Authentication, validation, uploads and errors
  routes/      Endpoints
  services/    Email and file storage
  utils/       Shared helpers
  validators/  Input rules
swagger.yaml   API documentation
```
