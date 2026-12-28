const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const schemas = require('../validators/auth.validator');

const router = Router();

router.post('/register', validate({ body: schemas.register }), controller.register);
router.post('/login', validate({ body: schemas.login }), controller.login);

module.exports = router;
