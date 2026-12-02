import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

const DEVELOPMENT_SECRET = 'fallback_dev_secret_change_in_prod';

function unauthorized(res) {
  return res.status(401).json({
    status: 'error',
    message: 'Unauthorized',
  });
}

export async function protect(req, res, next) {
  const authorization = req.headers.authorization;
  const bearerToken = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;
  const tokens = [bearerToken, req.cookies?.wv_token].filter(Boolean);

  if (tokens.length === 0) {
    return unauthorized(res);
  }

  for (const token of tokens) {
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || DEVELOPMENT_SECRET);
    } catch {
      continue;
    }

    if (
      !decoded ||
      typeof decoded !== 'object' ||
      !mongoose.isValidObjectId(decoded.userId)
    ) {
      continue;
    }

    const user = await User.findById(decoded.userId);
    if (user) {
      req.user = user;
      return next();
    }
  }

  return unauthorized(res);
}
