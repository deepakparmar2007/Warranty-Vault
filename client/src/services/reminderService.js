import api from './api.js';

export async function getReminderPreferences(config = {}) {
  const { data } = await api.get('/reminders/preferences', config);
  return data;
}

export async function updateReminderPreferences(preferences) {
  const { data } = await api.put('/reminders/preferences', preferences);
  return data;
}

export async function getNotifications(config = {}) {
  const { data } = await api.get('/reminders/notifications', config);
  return data;
}

export async function markNotificationRead(notificationId) {
  const { data } = await api.patch(
    `/reminders/notifications/${encodeURIComponent(notificationId)}/read`,
  );
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch('/reminders/notifications/mark-all-read');
  return data;
}

export async function getReminderLogs(config = {}) {
  const { data } = await api.get('/reminders/logs', config);
  return data;
}

export async function runUserReminderCheck() {
  const { data } = await api.post('/reminders/run-now');
  return data;
}
