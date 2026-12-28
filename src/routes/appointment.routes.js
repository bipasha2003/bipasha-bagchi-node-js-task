const { Router } = require('express');
const controller = require('../controllers/appointment.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/appointment.validator');
const { idParam } = require('../validators/common.validator');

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

module.exports = router;
