import nodemailer from 'nodemailer';
import { logger } from './logger.js';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send OTP Email
 * @param {string} email 
 * @param {string} otp 
 */
export const sendOTPEmail = async (email, otp) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    logger.warn(`Email credentials missing. Skipping OTP email to ${email}. OTP: ${otp}`);
    return;
  }

  try {
    const mailOptions = {
      from: `"BeatLoom" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Your BeatLoom Login OTP',
      text: `Your OTP for login is: ${otp}. It will expire in 5 minutes.`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2>Welcome back to BeatLoom!</h2>
          <p>Your one-time password for logging in is:</p>
          <h1 style="color: #000; letter-spacing: 5px; font-size: 32px;">${otp}</h1>
          <p>This OTP will expire in <strong>5 minutes</strong>.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    logger.info(`OTP sent to ${email}`);
  } catch (error) {
    logger.error(`Error sending OTP email: ${error.message}`);
    // Instead of failing the entire request, just log it so dev flow works
    // throw new Error('Failed to send OTP email');
  }
};

/**
 * Send Password Reset Email
 * @param {string} email 
 * @param {string} token 
 */
export const sendResetEmail = async (email, token) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    logger.warn(`Email credentials missing. Skipping reset email to ${email}. Token: ${token}`);
    return;
  }

  try {
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password/${token}`;
    
    const mailOptions = {
      from: `"BeatLoom" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Reset Your BeatLoom Password',
      text: `Click the link to reset your password: ${resetUrl}. This link will expire in 10 minutes.`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2>Password Reset Request</h2>
          <p>You requested a password reset for your BeatLoom account.</p>
          <p>Click the button below to set a new password:</p>
          <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px; margin: 20px 0;">Reset Password</a>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p>${resetUrl}</p>
          <p>This link will expire in <strong>10 minutes</strong>.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    logger.info(`Reset email sent to ${email}`);
  } catch (error) {
    logger.error(`Error sending reset email: ${error.message}`);
    // Instead of failing the entire request, just log it
    // throw new Error('Failed to send reset email');
  }
};
