import * as userService from './service.js';
import { logger } from '../../utils/logger.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true, // Needs to be true for cross-origin (Vercel to Render)
  sameSite: 'none', // Allow cross-origin cookies
  path: '/',
};

const ACCESS_MAX_AGE = 1 * 60 * 60 * 1000; // 1h
const REFRESH_MAX_AGE = 15 * 24 * 60 * 60 * 1000; // 15d

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, { ...COOKIE_OPTIONS, maxAge: ACCESS_MAX_AGE });
  res.cookie('refreshToken', refreshToken, { ...COOKIE_OPTIONS, maxAge: REFRESH_MAX_AGE });
};

export const register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    const { user, accessToken, refreshToken } = await userService.register({ fullName, email, password });
    
    setAuthCookies(res, accessToken, refreshToken);
    res.status(201).json({ success: true, user, accessToken, refreshToken });
  } catch (err) {
    logger.error(`Register error: ${err.message}`);
    res.status(400).json({ success: false, message: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const { user, accessToken, refreshToken } = await userService.login({ email, password });
    
    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ success: true, user, accessToken, refreshToken });
  } catch (err) {
    logger.error(`Login error: ${err.message}`);
    res.status(401).json({ success: false, message: err.message });
  }
};

export const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body;
    const { user, accessToken, refreshToken } = await userService.googleLogin(idToken);
    
    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ success: true, user, accessToken, refreshToken });
  } catch (err) {
    logger.error(`Google Auth error: ${err.message}`);
    res.status(401).json({ success: false, message: err.message });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const oldRefreshToken = req.cookies.refreshToken;
    if (!oldRefreshToken) throw new Error('No refresh token provided');

    const { accessToken, refreshToken } = await userService.refresh(oldRefreshToken);
    
    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ success: true, accessToken, refreshToken });
  } catch (err) {
    res.status(401).json({ success: false, message: err.message });
  }
};

export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    const logoutAll = req.query.all === 'true';

    await userService.logout(req.user.id, logoutAll ? null : refreshToken);
    
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    await userService.requestPasswordReset(email);
    res.status(200).json({ success: true, message: 'If an account exists, a reset link has been sent.' });
  } catch (_err) {
    logger.error('reset password error', _err);
    res.status(200).json({ success: true, message: 'If an account exists, a reset link has been sent.' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    await userService.resetPassword(token, password);
    res.status(200).json({ success: true, message: 'Password has been reset successfully' });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const requestOTP = async (req, res) => {
  try {
    const { email } = req.body;
    await userService.requestOTP(email);
    res.status(200).json({ success: true, message: 'OTP sent to your email' });
  } catch (err) {
    logger.error(`Request OTP error: ${err.message}`);
    res.status(400).json({ success: false, message: err.message });
  }
};

export const loginWithOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const { user, accessToken, refreshToken } = await userService.loginWithOTP(email, otp);
    
    setAuthCookies(res, accessToken, refreshToken);
    res.status(200).json({ success: true, user, accessToken, refreshToken });
  } catch (err) {
    logger.error(`OTP Login error: ${err.message}`);
    res.status(401).json({ success: false, message: err.message });
  }
};

export const getMe = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.status(200).json({ success: true, user: req.user });
};

export const updateProfile = async (req, res) => {
  try {
    const { fullName, email } = req.body;
    const updatedUser = await userService.updateProfile(req.user.id, { fullName, email });
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.status(200).json({ success: true, user: updatedUser });
  } catch (err) {
    logger.error(`Update profile error: ${err.message}`);
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters long');
    }
    await userService.updatePassword(req.user.id, currentPassword, newPassword);
    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    logger.error(`Update password error: ${err.message}`);
    res.status(400).json({ success: false, message: err.message });
  }
};

export const getAuthConfig = async (req, res) => {
  res.status(200).json({
    success: true,
    googleClientId: process.env.GOOGLE_CLIENT_ID || ""
  });
};

