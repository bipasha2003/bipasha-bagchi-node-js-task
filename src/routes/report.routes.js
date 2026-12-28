const { Router } = require('express');
const controller = require('../controllers/report.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/common.validator');
const schemas = require('../validators/report.validator');

const router = Router();

router.use(authenticate);

router
  .route('/')
  .all(requireRole('PATIENT'))
  .get(controller.listOwn)
  .post(upload, validate({ body: schemas.create }), controller.create);

router.get('/:id/download', validate({ params: idParam }), controller.download);
router.delete('/:id', requireRole('PATIENT'), validate({ params: idParam }), controller.remove);

module.exports = router;
