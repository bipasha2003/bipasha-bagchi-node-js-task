const { Router } = require('express');
const controller = require('../controllers/doctor.controller');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/doctor.validator');

const router = Router();

router.get('/', authenticate, validate({ query: schemas.search }), controller.search);

module.exports = router;
