import User from '../../models/User.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { sendOTPEmail, sendResetEmail } from '../../utils/mail.js';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error("JWT_SECRET must be defined in environment variables");
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

// Token expiration
const ACCESS_TOKEN_EXPIRY = '1h'; // Short-lived
const REFRESH_TOKEN_EXPIRY_DAYS = 15;

// Helper to hash token for DB storage
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
  // Generate a random plain text refresh token
  const refreshToken = crypto.randomBytes(40).toString('hex');
  return { accessToken, refreshToken };
};

export const register = async ({ fullName, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) throw new Error('User with this email already exists');

  const username = fullName.toLowerCase().replace(/\s+/g, '') + Math.floor(Math.random() * 1000);
  const user = new User({ fullName, email: normalizedEmail, password, username });
  
  const { accessToken, refreshToken } = generateTokens(user._id);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  user.refreshTokens.push({
    token: hashToken(refreshToken),
    expiresAt
  });

  await user.save();
  return { user: formatUser(user), accessToken, refreshToken };
};

export const login = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !(await user.comparePassword(password))) {
    throw new Error('Invalid email or password');
  }

  const { accessToken, refreshToken } = generateTokens(user._id);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  user.refreshTokens.push({
    token: hashToken(refreshToken),
    expiresAt
  });

  // Limit number of active sessions if needed
  if (user.refreshTokens.length > 5) user.refreshTokens.shift();

  await user.save();
  return { user: formatUser(user), accessToken, refreshToken };
};

export const googleLogin = async (idToken) => {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: GOOGLE_CLIENT_ID
  });
  const payload = ticket.getPayload();
  const { sub: googleId, email, name, picture } = payload;

  let user = await User.findOne({ $or: [{ googleId }, { email }] });

  if (!user) {
    user = new User({
      fullName: name,
      email,
      googleId,
      avatar: picture,
      username: name.toLowerCase().replace(/\s+/g, '') + Math.floor(Math.random() * 1000)
    });
  } else if (!user.googleId) {
    user.googleId = googleId;
    if (!user.avatar) user.avatar = picture;
  }

  const { accessToken, refreshToken } = generateTokens(user._id);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  user.refreshTokens.push({
    token: hashToken(refreshToken),
    expiresAt
  });

  await user.save();
  return { user: formatUser(user), accessToken, refreshToken };
};

export const refresh = async (oldRefreshToken) => {
  const hashedOldToken = hashToken(oldRefreshToken);
  const user = await User.findOne({ "refreshTokens.token": hashedOldToken });

  if (!user) {
    // Potential token reuse / theft detected
    throw new Error('Invalid refresh token or potential session hijacking');
  }

  // Find the token index
  const tokenIndex = user.refreshTokens.findIndex(rt => rt.token === hashedOldToken);
  const tokenData = user.refreshTokens[tokenIndex];

  if (new Date() > tokenData.expiresAt) {
    user.refreshTokens.splice(tokenIndex, 1);
    await user.save();
    throw new Error('Refresh token expired');
  }

  // ROTATION: Remove old, add new
  user.refreshTokens.splice(tokenIndex, 1);
  const { accessToken, refreshToken } = generateTokens(user._id);
  
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);
  user.refreshTokens.push({
    token: hashToken(refreshToken),
    expiresAt
  });

  await user.save();
  return { accessToken, refreshToken };
};

export const logout = async (userId, refreshToken) => {
  if (refreshToken) {
    const hashedToken = hashToken(refreshToken);
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: { token: hashedToken } }
    });
  } else {
    // Logout all devices
    await User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
  }
};

export const requestPasswordReset = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) throw new Error('User not found');

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = hashToken(resetToken);
  user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  await user.save();

  await sendResetEmail(normalizedEmail, resetToken);
  return resetToken; 
};

export const requestOTP = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) throw new Error('No account found with this email');

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);
  
  user.otp = hashedOtp;
  user.otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
  await user.save();

  await sendOTPEmail(normalizedEmail, otp);
};

export const loginWithOTP = async (email, otp) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  
  if (!user || !user.otp || !user.otpExpires) {
    console.error(`[AUTH] OTP Login failed for ${email}. User found: ${!!user}, OTP present: ${!!(user?.otp)}, Expires present: ${!!(user?.otpExpires)}`);
    throw new Error('OTP not requested or invalid');
  }

  if (new Date() > user.otpExpires) {
    throw new Error('OTP has expired');
  }

  const isMatch = await bcrypt.compare(otp, user.otp);
  if (!isMatch) {
    console.warn(`[AUTH] OTP mismatch for ${email}`);
    throw new Error('Invalid OTP');
  }

  console.info(`[AUTH] OTP login successful for ${email}`);

  user.otp = undefined;
  user.otpExpires = undefined;

  const { accessToken, refreshToken } = generateTokens(user._id);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  user.refreshTokens.push({
    token: hashToken(refreshToken),
    expiresAt
  });

  await user.save();
  return { user: formatUser(user), accessToken, refreshToken };
};

export const resetPassword = async (token, newPassword) => {
  const hashedToken = hashToken(token);
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) throw new Error('Reset token is invalid or has expired');

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
};

export const updateProfile = async (userId, { fullName, email }) => {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  if (email) {
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) throw new Error('Email already taken');
      user.email = normalizedEmail;
    }
  }

  if (fullName) user.fullName = fullName;

  await user.save();
  return formatUser(user);
};

export const updatePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  if (user.password) {
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) throw new Error('Incorrect current password');
  }

  user.password = newPassword;
  await user.save();
};

function formatUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    avatar: user.avatar,
  };
}
