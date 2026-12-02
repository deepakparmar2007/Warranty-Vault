import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bell,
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
  const location = useLocation();
  const { pathname } = location;
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const quickSearchInput = useRef(null);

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
              <button
                type="button"
                onClick={() => toast('Reminder notifications will appear here.')}
                aria-label="Notifications, unread placeholder"
                className="relative inline-flex size-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell aria-hidden="true" className="size-5" />
                <span className="absolute right-2 top-2 size-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-950" />
              </button>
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
