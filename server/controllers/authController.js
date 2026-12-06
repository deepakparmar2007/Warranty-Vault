import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { validationResult } from 'express-validator';
import Document from '../models/Document.js';
import Notification from '../models/Notification.js';
import Product from '../models/Product.js';
import ReminderLog from '../models/ReminderLog.js';
import User from '../models/User.js';
import ReminderPreference from '../models/ReminderPreference.js';
import {
  ImageKitConfigurationError,
  getImageKitClient,
} from '../config/imagekit.js';
import { getPrimaryClientOrigin } from '../config/clientOrigins.js';
import { deleteImageKitFileIfPresent } from '../services/imageKitService.js';
import { generateToken } from '../utils/generateToken.js';

const PASSWORD_SALT_ROUNDS = 10;
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
const GENERIC_RESET_MESSAGE =
  'If an account with that email exists, a reset link will be sent. If it does not arrive, try again later.';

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

function clearAuthCookie(res) {
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('wv_token', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  });
}

async function deliverPasswordResetEmail(user, resetUrl) {
  const { SMTP_HOST, SMTP_PASS, SMTP_USER } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    if (process.env.NODE_ENV === 'production') {
      console.error('Password reset email delivery is not configured in production.');
      return;
    }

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
  clearAuthCookie(res);
  return res.status(200).json({ message: 'Logged out successfully' });
}

export function getMe(req, res) {
  return res.status(200).json({ user: publicUser(req.user) });
}

export async function updateProfile(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }

  const allowedFields = new Set(['name', 'expiringSoonThresholdDays']);
  const unsupportedField = Object.keys(req.body || {}).find((field) => !allowedFields.has(field));
  if (unsupportedField) {
    return res.status(400).json({ message: `Unsupported profile field: ${unsupportedField}.` });
  }

  const name = req.body.name.trim();
  if (!name) {
    return res.status(400).json({ message: 'Name is required.' });
  }
  const expiringSoonThresholdDays = Number(req.body.expiringSoonThresholdDays);
  if (!Number.isInteger(expiringSoonThresholdDays) || expiringSoonThresholdDays < 1 || expiringSoonThresholdDays > 180) {
    return res.status(400).json({
      message: 'expiringSoonThresholdDays must be an integer between 1 and 180.',
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name, expiringSoonThresholdDays } },
    { new: true, runValidators: true },
  );
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.status(200).json({ user: publicUser(user) });
}

export async function changePassword(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }

  const allowedFields = new Set(['currentPassword', 'newPassword']);
  const unsupportedField = Object.keys(req.body || {}).find((field) => !allowedFields.has(field));
  if (unsupportedField) {
    return res.status(400).json({ message: `Unsupported password field: ${unsupportedField}.` });
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  if (!(await user.comparePassword(req.body.currentPassword))) {
    return res.status(401).json({ message: 'Invalid current password.' });
  }
  if (await user.comparePassword(req.body.newPassword)) {
    return res.status(400).json({ message: 'New password must be different from the current password.' });
  }

  user.passwordHash = await bcrypt.hash(req.body.newPassword, PASSWORD_SALT_ROUNDS);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return res.status(200).json({ message: 'Password updated successfully' });
}

export async function deleteAccount(req, res) {
  if (sendValidationErrors(req, res)) {
    return;
  }
  if (Object.keys(req.body || {}).some((field) => field !== 'password')) {
    return res.status(400).json({ message: 'Only password confirmation is accepted.' });
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  if (!(await user.comparePassword(req.body.password))) {
    return res.status(401).json({ message: 'Invalid password' });
  }

  const documents = await Document.find({ userId: user._id }).select('fileId').lean();
  const fileIds = [...new Set(documents.map(({ fileId }) => fileId).filter(Boolean))];
  if (fileIds.length > 0) {
    let imagekit;
    try {
      imagekit = getImageKitClient();
    } catch (error) {
      if (!(error instanceof ImageKitConfigurationError)) {
        throw error;
      }
      console.error(`Account deletion could not remove cloud files: ${error.message}`);
    }

    if (imagekit) {
      for (const fileId of fileIds) {
        try {
          await deleteImageKitFileIfPresent(imagekit, fileId);
        } catch (error) {
          console.error(`Account deletion could not remove an ImageKit file: ${error.message}`);
        }
      }
    }
  }

  await Promise.all([
    Document.deleteMany({ userId: user._id }),
    Product.deleteMany({ userId: user._id }),
    Notification.deleteMany({ userId: user._id }),
    ReminderLog.deleteMany({ userId: user._id }),
    ReminderPreference.deleteMany({ userId: user._id }),
  ]);
  await User.deleteOne({ _id: user._id });
  clearAuthCookie(res);

  return res.status(200).json({
    message: 'Account and all associated data permanently deleted',
  });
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

  const clientUrl = getPrimaryClientOrigin();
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
