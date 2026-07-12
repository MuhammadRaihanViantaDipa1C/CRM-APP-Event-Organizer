const express = require('express');
const { register, login, getMe, googleLogin } = require('../controllers/auth.controller');
const { authGuard } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleLogin);
router.get('/me', authGuard, getMe);

module.exports = router;
