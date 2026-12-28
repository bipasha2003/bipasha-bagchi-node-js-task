const { Router } = require('express');
const controller = require('../controllers/appointment.controller');
const noteController = require('../controllers/note.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/appointment.validator');
const { idParam } = require('../validators/common.validator');
const noteSchemas = require('../validators/note.validator');

const router = Router();

router.use(authenticate);

router
  .route('/')
  .get(validate({ query: schemas.list }), controller.list)
  .post(requireRole('PATIENT'), validate({ body: schemas.create }), controller.create);

router.patch(
  '/:id/status',
  requireRole('DOCTOR'),
  validate({ params: idParam, body: schemas.updateStatus }),
  controller.updateStatus
);

router
  .route('/:id/notes')
  .get(validate({ params: idParam }), noteController.list)
  .post(
    requireRole('DOCTOR'),
    validate({ params: idParam, body: noteSchemas.create }),
    noteController.create
  );

module.exports = router;
