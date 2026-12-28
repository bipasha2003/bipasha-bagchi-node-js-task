const { Router } = require('express');
const controller = require('../controllers/patient.controller');
const reportController = require('../controllers/report.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common.validator');
const schemas = require('../validators/patient.validator');

const router = Router();

router.use(authenticate);

router
  .route('/me')
  .all(requireRole('PATIENT'))
  .get(controller.getOwnProfile)
  .put(validate({ body: schemas.updateProfile }), controller.updateOwnProfile);

router.get('/:id', requireRole('DOCTOR'), validate({ params: idParam }), controller.getPatientProfile);

router.get(
  '/:id/reports',
  requireRole('DOCTOR'),
  validate({ params: idParam }),
  reportController.listForPatient
);

module.exports = router;
