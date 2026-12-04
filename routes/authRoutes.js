const express = require('express');
const controller = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.post('/forgot-password', controller.forgotPassword);
router.post('/reset-password/:token', controller.resetPassword);
router.get('/me', protect, controller.me);
router.put('/profile', protect, controller.updateProfile);
router.put('/change-password', protect, controller.changePassword);

module.exports = router;
