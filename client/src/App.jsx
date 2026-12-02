import { useEffect, useState } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Moon,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { useTheme } from './context/useTheme.js';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  SkeletonRow,
  StatusBadge,
} from './components/ui/index.js';
import { PRODUCT_CATEGORIES } from './utils/constants.js';

const apiUrl = import.meta.env.VITE_API_URL;

function requestHealth(signal) {
  return axios.get(`${apiUrl}/health`, { signal }).then(({ data }) => data);
}

function mapHealthResponse(data) {
  return {
    status: data.status,
    service: data.service,
    timestamp: data.timestamp,
    message: data.status === 'ok' ? 'API is reachable' : 'Backend returned an unexpected status.',
  };
}

function mapHealthError(error) {
  return {
    status: 'error',
    service: 'Warranty Vault API',
    timestamp: null,
    message: error.response?.data?.message || error.message,
  };
}

function BackendHealthStatus() {
  const [connection, setConnection] = useState({
    status: apiUrl ? 'checking' : 'error',
    service: 'Warranty Vault API',
    timestamp: null,
    message: apiUrl ? 'Checking backend connection...' : 'VITE_API_URL is not configured.',
  });

  function retryHealthCheck() {
    if (!apiUrl) {
      return;
    }

    setConnection((current) => ({
      ...current,
      status: 'checking',
      message: 'Checking backend connection...',
    }));
    requestHealth()
      .then((data) => setConnection(mapHealthResponse(data)))
      .catch((error) => {
        if (!axios.isCancel(error)) {
          setConnection(mapHealthError(error));
        }
      });
  }

  useEffect(() => {
    const controller = new AbortController();
    if (apiUrl) {
      requestHealth(controller.signal)
        .then((data) => setConnection(mapHealthResponse(data)))
        .catch((error) => {
          if (!axios.isCancel(error)) {
            setConnection(mapHealthError(error));
          }
        });
    }
    return () => controller.abort();
  }, []);

  const connected = connection.status === 'ok';
  const statusStyles = connected
    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    : connection.status === 'checking'
      ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
  const StatusIcon = connected ? CheckCircle2 : connection.status === 'checking' ? Clock3 : CircleAlert;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full ${statusStyles}`}>
        <StatusIcon aria-hidden="true" className={`size-4 ${connection.status === 'checking' ? 'animate-pulse' : ''}`} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{connection.service}</p>
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100" aria-live="polite">
          {connection.status === 'checking' ? 'Checking connection' : connection.message}
        </p>
      </div>
      <span className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${statusStyles}`}>
        {connected ? 'Online' : connection.status === 'checking' ? 'Checking' : 'Offline'}
      </span>
      <Button
        variant="ghost"
        size="sm"
        isLoading={connection.status === 'checking'}
        onClick={retryHealthCheck}
        aria-label="Retry backend connection"
        title="Retry backend connection"
      >
        <RefreshCw aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <Button
      variant="outline"
      size="sm"
      leftIcon={theme === 'dark' ? <Sun aria-hidden="true" className="size-4" /> : <Moon aria-hidden="true" className="size-4" />}
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
    >
      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </Button>
  );
}

function DesignSystemShowcase() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  function showToast() {
    toast.success('Your design system is ready to use.');
  }

  function closeModal() {
    setIsModalOpen(false);
  }

  return (
    <div className="min-h-screen bg-surface-light text-slate-900 transition-colors dark:bg-surface-dark dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-navy text-white shadow-sm">
              <ShieldCheck aria-hidden="true" className="size-6" />
            </span>
            <div>
              <p className="font-bold tracking-tight text-brand-navy dark:text-white">Warranty Vault</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Product & warranty management</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <BackendHealthStatus />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-9 max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            <Sparkles aria-hidden="true" className="size-3.5" />
            UI foundation
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy dark:text-white sm:text-4xl">
            Design system showcase
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-400">
            A consistent, accessible set of building blocks for protecting the things you own.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Buttons</CardTitle>
              <CardDescription>Clear actions with consistent states and hierarchy.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button leftIcon={<Plus aria-hidden="true" className="size-4" />} onClick={showToast}>
                  Primary action
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="ghost" rightIcon={<ArrowUpRight aria-hidden="true" className="size-4" />}>
                  Ghost
                </Button>
                <Button size="sm">Small</Button>
                <Button size="lg">Large</Button>
                <Button isLoading>Saving</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Form controls</CardTitle>
              <CardDescription>Accessible labels, helpful hints, and validation-ready inputs.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Input
                  label="Product name"
                  placeholder="e.g. Wireless headphones"
                  leftIcon={<Package aria-hidden="true" className="size-4" />}
                  helperText="Use the name shown on your receipt."
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Category"
                    options={PRODUCT_CATEGORIES}
                    placeholder="Choose a category"
                    defaultValue=""
                  />
                  <Input label="Account password" type="password" placeholder="Enter password" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Warranty status</CardTitle>
              <CardDescription>Color and icon cues make coverage easy to scan.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status="Active" daysRemaining={245} />
                <StatusBadge status="Expiring Soon" daysRemaining={12} />
                <StatusBadge status="Expired" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dialog & empty state</CardTitle>
              <CardDescription>Focused interactions for the next step in your workflow.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setIsModalOpen(true)}>Open modal preview</Button>
                <Button
                  variant="outline"
                  leftIcon={<Plus aria-hidden="true" className="size-4" />}
                  onClick={() => toast('Start by adding your first product.')}
                >
                  Add a product
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Loading state</CardTitle>
              <CardDescription>Keep page structure stable while warranty details load.</CardDescription>
            </CardHeader>
            <CardContent>
              <SkeletonRow />
              <SkeletonRow />
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            <EmptyState
              icon={Package}
              title="Your vault is ready"
              description="Add a product to keep its receipt, warranty, and service details together."
              action={
                <Button
                  leftIcon={<Plus aria-hidden="true" className="size-4" />}
                  onClick={() => toast('Product creation will be available soon.')}
                >
                  Add your first product
                </Button>
              }
            />
          </div>
        </div>
      </main>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title="A clear view of every warranty"
        description="Keep product details and proof of purchase together, so your next claim is easier."
      >
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-medium text-slate-900 dark:text-white">Coverage at a glance</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Track expiry dates and keep important documents close at hand.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={closeModal}>Close</Button>
          <Button onClick={() => { closeModal(); showToast(); }}>Sounds good</Button>
        </div>
      </Modal>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <DesignSystemShowcase />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          className: 'font-sans',
        }}
      />
    </ThemeProvider>
  );
}

export default App;
