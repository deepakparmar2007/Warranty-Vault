import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body, param } from 'express-validator';
import {
  changePassword,
  deleteAccount,
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

function createAuthLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts. Please try again later.' },
  });
}

const emailRule = () =>
  body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.');

const passwordRule = (field = 'password') =>
  body(field)
    .isString()
    .withMessage('Password is required.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter.')
    .matches(/\d/)
    .withMessage('Password must contain at least one number.');

router.post(
  '/register',
  createAuthLimiter(),
  body('name').isString().withMessage('Name is required.').bail().trim().notEmpty().withMessage('Name is required.').isLength({ max: 80 }).withMessage('Name must be 80 characters or fewer.'),
  emailRule(),
  passwordRule(),
  register,
);
router.post(
  '/login',
  createAuthLimiter(),
  emailRule(),
  body('password').isString().withMessage('Password is required.').bail().notEmpty().withMessage('Password is required.'),
  login,
);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put(
  '/profile',
  protect,
  body('name')
    .isString()
    .withMessage('Name is required.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Name is required.')
    .isLength({ max: 80 })
    .withMessage('Name must be 80 characters or fewer.'),
  body('expiringSoonThresholdDays')
    .isInt({ min: 1, max: 180 })
    .withMessage('Warranty threshold must be an integer from 1 to 180 days.'),
  updateProfile,
);
router.put(
  '/change-password',
  protect,
  body('currentPassword')
    .isString()
    .withMessage('Current password is required.')
    .bail()
    .notEmpty()
    .withMessage('Current password is required.'),
  passwordRule('newPassword'),
  changePassword,
);
router.delete(
  '/account',
  protect,
  body('password')
    .isString()
    .withMessage('Password is required.')
    .bail()
    .notEmpty()
    .withMessage('Password is required.'),
  deleteAccount,
);
router.post('/forgot-password', createAuthLimiter(), emailRule(), forgotPassword);
router.post(
  '/reset-password/:token',
  param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid reset token.'),
  passwordRule(),
  resetPassword,
);

export default router;
