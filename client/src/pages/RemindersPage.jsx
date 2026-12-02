import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Check,
  CheckCheck,
  CircleAlert,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from '../components/ui/index.js';
import {
  getNotifications,
  getReminderLogs,
  getReminderPreferences,
  markAllNotificationsRead,
  markNotificationRead,
  runUserReminderCheck,
  updateReminderPreferences,
} from '../services/reminderService.js';

const INTERVAL_OPTIONS = [30, 15, 7, 3, 1];
const DEFAULT_PREFERENCES = {
  emailEnabled: true,
  inAppEnabled: true,
  intervals: [30, 7, 1],
};
const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateTimeFormatter.format(date) : 'Date unavailable';
}

function PreferenceToggle({ checked, description, label, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

function DeliveryStatus({ status }) {
  const styles = {
    sent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    pending: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    failed: 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  };
  const label = status ? `${status.charAt(0).toUpperCase()}${status.slice(1)}` : 'Unknown';

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
      {label}
    </span>
  );
}

function productFromReference(reference) {
  return reference && typeof reference === 'object' ? reference : null;
}

function RemindersPage() {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [notifications, setNotifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getReminderPreferences({ signal: controller.signal }),
      getNotifications({ signal: controller.signal }),
      getReminderLogs({ signal: controller.signal }),
    ])
      .then(([preferenceResult, notificationResult, logResult]) => {
        setPreferences(preferenceResult.preferences);
        setNotifications(notificationResult.notifications);
        setUnreadCount(notificationResult.unreadCount);
        setLogs(logResult.logs);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(error.response?.data?.message || 'Reminder settings and activity could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  function updatePreference(key, value) {
    setPreferences((current) => ({ ...current, [key]: value }));
  }

  function toggleInterval(interval) {
    setPreferences((current) => {
      const currentIntervals = current.intervals || [];
      const intervals = currentIntervals.includes(interval)
        ? currentIntervals.filter((value) => value !== interval)
        : [...currentIntervals, interval];
      return { ...current, intervals: intervals.sort((left, right) => right - left) };
    });
  }

  async function savePreferences() {
    setIsSaving(true);
    try {
      const result = await updateReminderPreferences(preferences);
      setPreferences(result.preferences);
      toast.success('Reminder preferences saved.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Reminder preferences could not be saved.');
    } finally {
      setIsSaving(false);
    }
  }

  async function refreshActivity() {
    const [notificationResult, logResult] = await Promise.all([
      getNotifications(),
      getReminderLogs(),
    ]);
    setNotifications(notificationResult.notifications);
    setUnreadCount(notificationResult.unreadCount);
    setLogs(logResult.logs);
  }

  async function checkRemindersNow() {
    setIsChecking(true);
    try {
      const { summary } = await runUserReminderCheck();
      const delivered = summary.notificationsCreated + summary.emailsSent;
      if (delivered > 0) {
        toast.success(
          `${summary.notificationsCreated} in-app alert(s) and ${summary.emailsSent} email reminder(s) processed.`,
        );
      } else if (summary.failures > 0) {
        toast.error(`${summary.failures} reminder delivery attempt(s) failed.`);
      } else {
        toast('No new reminders were due. Previously sent reminders are not duplicated.');
      }
      await refreshActivity();
    } catch (error) {
      toast.error(error.response?.data?.message || 'The reminder check could not be completed.');
    } finally {
      setIsChecking(false);
    }
  }

  async function handleMarkRead(notificationId) {
    try {
      await markNotificationRead(notificationId);
      setNotifications((current) =>
        current.map((notification) =>
          notification._id === notificationId ? { ...notification, isRead: true } : notification,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Notification could not be marked as read.');
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Notifications could not be marked as read.');
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Reminders could not be loaded"
        description={loadError}
        action={
          <Button variant="outline" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Stay ahead of expiry dates</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Reminders &amp; Alerts
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Choose when to be notified and review how reminder deliveries are progressing.
          </p>
        </div>
        <Button
          isLoading={isChecking}
          leftIcon={<RefreshCw aria-hidden="true" className="size-4" />}
          onClick={checkRemindersNow}
        >
          Check &amp; Send Reminders Now
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Reminder preferences</CardTitle>
          <CardDescription>Choose delivery channels and the milestones that matter to you.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 md:grid-cols-2">
            <PreferenceToggle
              checked={preferences.inAppEnabled}
              label="In-App Notifications"
              description="Show reminders in your notification center."
              onChange={(value) => updatePreference('inAppEnabled', value)}
            />
            <PreferenceToggle
              checked={preferences.emailEnabled}
              label="Email Alerts"
              description="Send warranty reminders to your account email."
              onChange={(value) => updatePreference('emailEnabled', value)}
            />
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Reminder days before expiry
            </legend>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              If a scheduled day is missed, the next daily check can catch its nearest upcoming milestone.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {INTERVAL_OPTIONS.map((interval) => {
                const selected = (preferences.intervals || []).includes(interval);
                return (
                  <button
                    key={interval}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleInterval(interval)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {selected && <Check aria-hidden="true" className="size-4" />}
                    {interval} Day{interval === 1 ? '' : 's'}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button
              isLoading={isSaving}
              leftIcon={<Save aria-hidden="true" className="size-4" />}
              onClick={savePreferences}
            >
              Save Preferences
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>In-App Notifications</CardTitle>
            <CardDescription>{unreadCount} unread notification(s).</CardDescription>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<CheckCheck aria-hidden="true" className="size-4" />}
              onClick={handleMarkAllRead}
            >
              Mark all read
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {notifications.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.map((notification) => {
                const product = productFromReference(notification.productId);
                return (
                  <li key={notification._id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                    <span
                      aria-label={notification.isRead ? 'Read' : 'Unread'}
                      className={`mt-1.5 size-2.5 shrink-0 rounded-full ${
                        notification.isRead ? 'bg-slate-300 dark:bg-slate-700' : 'bg-indigo-500'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{notification.title}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {notification.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <time dateTime={notification.createdAt}>{formatTimestamp(notification.createdAt)}</time>
                        {product?._id && (
                          <Link
                            to={`/products/${product._id}`}
                            className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                          >
                            {product.name || 'View product'}
                          </Link>
                        )}
                      </div>
                    </div>
                    {!notification.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Check aria-hidden="true" className="size-4" />}
                        onClick={() => handleMarkRead(notification._id)}
                      >
                        Mark as Read
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={BellRing}
              title="No notifications yet"
              description="When a reminder milestone is reached, your alerts will appear here."
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reminder delivery logs</CardTitle>
          <CardDescription>Persistent delivery history for your reminder milestones.</CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th scope="col" className="pb-3 pr-4 font-semibold">Product</th>
                    <th scope="col" className="pb-3 pr-4 font-semibold">Alert milestone</th>
                    <th scope="col" className="pb-3 pr-4 font-semibold">Channel</th>
                    <th scope="col" className="pb-3 pr-4 font-semibold">Status</th>
                    <th scope="col" className="pb-3 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {logs.map((log) => {
                    const product = productFromReference(log.productId);
                    return (
                      <tr key={log._id}>
                        <td className="py-3 pr-4">
                          {product?._id ? (
                            <Link
                              to={`/products/${product._id}`}
                              className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                            >
                              {product.name}
                            </Link>
                          ) : (
                            <span className="text-slate-500">Product unavailable</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                          {log.intervalDays} day{log.intervalDays === 1 ? '' : 's'} before
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                          {log.channel === 'in-app' ? 'In-App' : 'Email'}
                        </td>
                        <td className="py-3 pr-4"><DeliveryStatus status={log.status} /></td>
                        <td className="py-3 text-slate-500 dark:text-slate-400">
                          {formatTimestamp(log.updatedAt || log.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={ShieldCheck}
              title="No delivery history"
              description="Persistent reminder attempts will be listed here after a milestone is due."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default RemindersPage;
