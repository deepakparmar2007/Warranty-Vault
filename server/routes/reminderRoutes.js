import { Router } from 'express';
import {
  getNotifications,
  getPreferences,
  getReminderLogs,
  markAllNotificationsRead,
  markNotificationRead,
  runUserReminderCheck,
  triggerGlobalCron,
  updatePreferences,
} from '../controllers/reminderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/trigger-cron', triggerGlobalCron);
router.use(protect);
router.get('/preferences', getPreferences);
router.put('/preferences', updatePreferences);
router.get('/notifications', getNotifications);
router.patch('/notifications/mark-all-read', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);
router.get('/logs', getReminderLogs);
router.post('/run-now', runUserReminderCheck);

export default router;
