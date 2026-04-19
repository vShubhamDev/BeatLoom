import express from 'express';
import * as userController from './controller.js';
import { protect } from '../../middleware/auth.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiting for auth routes
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { message: 'Too many requests, please try again later' }
});

router.post('/register', authLimit, userController.register);
router.post('/login', authLimit, userController.login);
router.post('/request-otp', authLimit, userController.requestOTP);
router.post('/login-otp', authLimit, userController.loginWithOTP);
router.post('/google', authLimit, userController.googleAuth);
router.get('/config', userController.getAuthConfig);
router.post('/refresh', userController.refreshToken);

router.post('/forgot-password', authLimit, userController.forgotPassword);
router.post('/reset-password', authLimit, userController.resetPassword);

// Protected routes
router.get('/me', protect, userController.getMe);
router.put('/profile', protect, userController.updateProfile);
router.put('/update-password', protect, userController.updatePassword);
router.post('/logout', protect, userController.logout);

export default router;
