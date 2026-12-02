import jwt from 'jsonwebtoken';

const TOKEN_EXPIRY = '7d';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const DEVELOPMENT_SECRET = 'fallback_dev_secret_change_in_prod';

export function generateToken(res, userId) {
  const token = jwt.sign(
    { userId: userId.toString() },
    process.env.JWT_SECRET || DEVELOPMENT_SECRET,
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
