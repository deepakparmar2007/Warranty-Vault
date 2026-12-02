import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bell,
  CheckCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import Logo from '../common/Logo.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import { useAuth } from '../../context/useAuth.js';
import { Button } from '../ui/index.js';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/reminderService.js';

const navigation = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/products', icon: Package, end: true },
  { label: 'Add Product', to: '/products/new', icon: Plus, end: true },
  { label: 'Reminders', to: '/reminders', icon: Bell, end: true },
  { label: 'Settings', to: '/settings', icon: Settings, end: true },
];

function DashboardLayout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isNotificationsLoading, setIsNotificationsLoading] = useState(true);
  const location = useLocation();
  const { pathname } = location;
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const quickSearchInput = useRef(null);
  const notificationPanelRef = useRef(null);

  const refreshNotifications = useCallback(async (config = {}) => {
    try {
      const result = await getNotifications(config);
      if (!Array.isArray(result.notifications) || !Number.isSafeInteger(result.unreadCount)) {
        throw new Error('The notification response was incomplete.');
      }
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (error) {
      if (!config.signal?.aborted) {
        toast.error(error.response?.data?.message || 'Notifications could not be loaded.');
      }
    } finally {
      if (!config.signal?.aborted) {
        setIsNotificationsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const updateDesktopState = () => {
      setIsDesktop(mediaQuery.matches);
      if (mediaQuery.matches) {
        setIsMobileNavOpen(false);
      }
    };

    mediaQuery.addEventListener('change', updateDesktopState);
    return () => mediaQuery.removeEventListener('change', updateDesktopState);
  }, []);

  useEffect(() => {
    if (quickSearchInput.current) {
      quickSearchInput.current.value = new URLSearchParams(location.search).get('search') || '';
    }
  }, [location.search]);

  useEffect(() => {
    const controller = new AbortController();
    getNotifications({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        if (!Array.isArray(result.notifications) || !Number.isSafeInteger(result.unreadCount)) {
          throw new Error('The notification response was incomplete.');
        }
        setNotifications(result.notifications);
        setUnreadCount(result.unreadCount);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          toast.error(error.response?.data?.message || 'Notifications could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsNotificationsLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!isNotificationsOpen) {
      return undefined;
    }

    function closeOnOutsideClick(event) {
      if (!notificationPanelRef.current?.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setIsNotificationsOpen(false);
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isNotificationsOpen]);

  function closeMobileNav() {
    setIsMobileNavOpen(false);
  }

  function submitQuickSearch(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const query = String(formData.get('search') || '').trim();
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : '/products');
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      toast.error(error.response?.data?.message || 'You were signed out locally, but the server could not be reached.');
    } finally {
      navigate('/login', { replace: true });
    }
  }

  async function handleNotificationClick(notification) {
    setIsNotificationsOpen(false);
    if (!notification.isRead) {
      try {
        await markNotificationRead(notification._id);
        setNotifications((current) =>
          current.map((item) =>
            item._id === notification._id ? { ...item, isRead: true } : item,
          ),
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (error) {
        toast.error(error.response?.data?.message || 'Notification could not be marked as read.');
      }
    }

    const productId =
      notification.productId && typeof notification.productId === 'object'
        ? notification.productId._id
        : notification.productId;
    navigate(productId ? `/products/${productId}` : '/reminders');
  }

  async function handleMarkAllNotificationsRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Notifications could not be marked as read.');
    }
  }

  function toggleNotifications() {
    const open = !isNotificationsOpen;
    setIsNotificationsOpen(open);
    if (open) {
      setIsNotificationsLoading(true);
      void refreshNotifications();
    }
  }

  return (
    <div className="min-h-screen bg-surface-light text-slate-900 dark:bg-surface-dark dark:text-slate-100">
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
          onClick={closeMobileNav}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950 lg:translate-x-0 print:hidden ${
          isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Workspace sidebar"
        aria-hidden={!isDesktop && !isMobileNavOpen}
        inert={!isDesktop && !isMobileNavOpen}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
          <Logo />
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            onClick={closeMobileNav}
            aria-label="Close sidebar"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Main navigation">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navigation.map(({ end, icon: Icon, label, to }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeMobileNav}
              className={({ isActive }) => {
                const isProductSubroute =
                  to === '/products' &&
                  pathname.startsWith('/products/') &&
                  pathname !== '/products/new';
                const isCurrent = isActive || isProductSubroute;

                return `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                }`;
              }}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {user?.name?.trim()?.charAt(0)?.toUpperCase() || 'WV'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user?.name || 'Your account'}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email || 'Personal vault'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
          >
            <LogOut aria-hidden="true" className="size-4" />
            Log out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 print:hidden">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={isMobileNavOpen}
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>

            <form
              onSubmit={submitQuickSearch}
              role="search"
              className="relative hidden max-w-md flex-1 md:block"
            >
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={quickSearchInput}
                type="search"
                name="search"
                defaultValue={new URLSearchParams(location.search).get('search') || ''}
                maxLength={100}
                aria-label="Search products"
                placeholder="Search products, brands, sellers, or serial numbers"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              />
            </form>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <ThemeToggle showLabel={false} />
              <div ref={notificationPanelRef} className="relative">
                <button
                  type="button"
                  onClick={toggleNotifications}
                  aria-label={`Notifications, ${unreadCount} unread`}
                  aria-expanded={isNotificationsOpen}
                  aria-controls="notification-popover"
                  className="relative inline-flex size-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Bell aria-hidden="true" className="size-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
                {isNotificationsOpen && (
                  <section
                    id="notification-popover"
                    aria-label="Recent notifications"
                    className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:w-96"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</h2>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {unreadCount} unread
                        </p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllNotificationsRead}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {isNotificationsLoading ? (
                        <p role="status" className="px-4 py-8 text-center text-sm text-slate-500">
                          Loading notifications...
                        </p>
                      ) : notifications.length > 0 ? (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {notifications.slice(0, 8).map((notification) => (
                            <li key={notification._id}>
                              <button
                                type="button"
                                onClick={() => handleNotificationClick(notification)}
                                className="flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                              >
                                <span
                                  aria-label={notification.isRead ? 'Read' : 'Unread'}
                                  className={`mt-1.5 inline-flex size-2.5 shrink-0 rounded-full ${
                                    notification.isRead ? 'bg-slate-300 dark:bg-slate-700' : 'bg-indigo-500'
                                  }`}
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {notification.title}
                                  </span>
                                  <span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                                    {notification.message}
                                  </span>
                                  <span className="mt-1 block text-[11px] text-slate-400">
                                    {new Date(notification.createdAt).toLocaleString()}
                                  </span>
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                          You are all caught up.
                        </p>
                      )}
                    </div>
                    <Link
                      to="/reminders"
                      onClick={() => setIsNotificationsOpen(false)}
                      className="flex items-center justify-center gap-2 border-t border-slate-100 px-4 py-3 text-sm font-semibold text-indigo-600 hover:bg-slate-50 dark:border-slate-800 dark:text-indigo-400 dark:hover:bg-slate-800"
                    >
                      <CheckCheck aria-hidden="true" className="size-4" />
                      View all in Reminders
                    </Link>
                  </section>
                )}
              </div>
              <Link to="/products/new" className="hidden sm:block">
                <Button size="sm" leftIcon={<Plus aria-hidden="true" className="size-4" />}>
                  Add Product
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8 print:min-h-0 print:max-w-none print:px-0 print:py-0">
          <Outlet />
          <footer className="mt-12 border-t border-slate-200 py-5 text-center text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400 print:hidden">
            Warranty calculations are based on user-provided purchase and document records.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
