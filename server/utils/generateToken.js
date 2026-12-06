import jwt from 'jsonwebtoken';
import { getJwtSecret } from './jwtSecret.js';

const TOKEN_EXPIRY = '7d';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function generateToken(res, userId) {
  const token = jwt.sign(
    { userId: userId.toString() },
    getJwtSecret(),
    { expiresIn: TOKEN_EXPIRY },
  );
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('wv_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  });

  return token;
}
