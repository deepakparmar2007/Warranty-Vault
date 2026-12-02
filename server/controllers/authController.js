import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import ReminderPreference from '../models/ReminderPreference.js';
import { generateToken } from '../utils/generateToken.js';

const PASSWORD_SALT_ROUNDS = 10;
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
const GENERIC_RESET_MESSAGE = 'If an account with that email exists, a reset link has been sent.';

function sendValidationErrors(req, res) {
  const validation = validationResult(req);
  if (validation.isEmpty()) {
    return false;
  }

  res.status(400).json({
    message: 'Validation failed.',
    errors: validation.array({ onlyFirstError: true }).map(({ msg, path }) => ({
      field: path,
      message: msg,
    })),
  });
  return true;
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    expiringSoonThresholdDays: user.expiringSoonThresholdDays,
  };
}

function passwordResetHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function deliverPasswordResetEmail(user, resetUrl) {
  const { SMTP_HOST, SMTP_PASS, SMTP_USER } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.info(`Password reset URL for ${user.email}: ${resetUrl}`);
    return;
  }

  const configuredPort = Number.parseInt(process.env.SMTP_PORT, 10);
  const port = Number.isInteger(configuredPort) && configuredPort > 0 ? configuredPort : 587;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  try {
    await transporter.sendMail({
      from: SMTP_USER,
      to: user.email,
      subject: 'Reset your Warranty Vault password',
      text: `Use this link to reset your Warranty Vault password. It expires in 15 minutes:\n\n${resetUrl}`,
    });
  } catch (error) {
    console.error(`Password reset email delivery failed for ${user.email}: ${error.message}`);
  }
}

export async function register(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }

  const { name, password } = req.body;
  const email = req.body.email.trim().toLowerCase();
  const existingUser = await User.exists({ email });
  if (existingUser) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    throw error;
  }

  await ReminderPreference.create({ userId: user._id });
  const token = generateToken(res, user._id);

  return res.status(201).json({
    token,
    user: publicUser(user),
  });
}

export async function login(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(req.body.password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = generateToken(res, user._id);
  return res.status(200).json({
    token,
    user: publicUser(user),
  });
}

export function logout(_req, res) {
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('wv_token', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  });
  return res.status(200).json({ message: 'Logged out successfully' });
}

export function getMe(req, res) {
  return res.status(200).json({ user: publicUser(req.user) });
}

export async function forgotPassword(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(200).json({ message: GENERIC_RESET_MESSAGE });
  }

  const rawToken = randomBytes(32).toString('hex');
  user.resetPasswordToken = passwordResetHash(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
  await user.save();

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const resetUrl = `${clientUrl}/reset-password/${rawToken}`;
  await deliverPasswordResetEmail(user, resetUrl);

  return res.status(200).json({ message: GENERIC_RESET_MESSAGE });
}

export async function resetPassword(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }

  const user = await User.findOne({
    resetPasswordToken: passwordResetHash(req.params.token),
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    return res.status(400).json({ message: 'Invalid or expired reset token.' });
  }

  user.passwordHash = await bcrypt.hash(req.body.password, PASSWORD_SALT_ROUNDS);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  const token = generateToken(res, user._id);
  return res.status(200).json({
    token,
    user: publicUser(user),
  });
}
