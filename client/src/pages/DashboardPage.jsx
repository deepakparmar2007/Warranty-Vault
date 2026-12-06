import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CircleAlert,
  Clock3,
  FileText,
  IndianRupee,
  Image as ImageIcon,
  Package,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SkeletonCard,
  StatusBadge,
} from '../components/ui/index.js';
import ProductImage from '../components/products/ProductImage.jsx';
import { useAuth } from '../context/useAuth.js';
import { getDashboardStats } from '../services/productService.js';
import {
  formatDaysRemaining,
  formatDisplayDate,
  formatIndianCurrency,
} from '../utils/warrantyHelpers.js';

const numberFormatter = new Intl.NumberFormat('en-IN');

const metricStyles = {
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  violet: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
};

const healthSegments = [
  { key: 'activeCount', label: 'Active', color: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  { key: 'expiringSoonCount', label: 'Expiring soon', color: 'bg-amber-400', text: 'text-amber-700 dark:text-amber-300' },
  { key: 'expiredCount', label: 'Expired', color: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
];

function MetricCard({ title, value, caption, icon: Icon, color }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
        </div>
        <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${metricStyles[color]}`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
      {caption && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{caption}</p>}
    </Card>
  );
}

function DashboardLoadingState() {
  return (
    <div className="space-y-6" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => <SkeletonCard key={index} />)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => <SkeletonCard key={index} />)}
      </div>
    </div>
  );
}

function OnboardingCard({ onAddProduct }) {
  const steps = [
    'Add a product and its purchase details.',
    'Enter the warranty term to calculate expiry dates.',
    'Attach receipts and warranty cards to keep records together.',
  ];

  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-6 dark:from-indigo-950/50 dark:via-slate-900 dark:to-violet-950/30 sm:p-9">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
          <Sparkles aria-hidden="true" className="size-6" />
        </span>
        <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Your warranty vault starts here
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          Add your first product to see warranty coverage, upcoming expiry dates, and saved documents in one place.
        </p>
        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-xl border border-white/80 bg-white/80 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200"
            >
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <Button
          className="mt-7"
          leftIcon={<Plus aria-hidden="true" className="size-4" />}
          onClick={onAddProduct}
        >
          Add Your First Product
        </Button>
      </div>
    </Card>
  );
}

function WarrantyHealthCard({ stats }) {
  const total = stats.totalProducts;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Warranty health</CardTitle>
        <CardDescription>Coverage status across your products.</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          role="img"
          aria-label={`${stats.activeCount} active, ${stats.expiringSoonCount} expiring soon, and ${stats.expiredCount} expired warranties`}
          className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        >
          {healthSegments.map((segment) => {
            const count = stats[segment.key];
            return (
              <span
                key={segment.key}
                className={`${segment.color} transition-[width]`}
                style={{ width: `${(count / total) * 100}%` }}
              />
            );
          })}
        </div>
        <div className="mt-5 space-y-3">
          {healthSegments.map((segment) => {
            const count = stats[segment.key];
            const percentage = Math.round((count / total) * 100);
            return (
              <div key={segment.key} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`size-2.5 shrink-0 rounded-full ${segment.color}`} />
                  <span className="truncate text-sm text-slate-600 dark:text-slate-300">{segment.label}</span>
                </div>
                <span className="shrink-0 text-sm font-semibold text-slate-900 dark:text-white">
                  {numberFormatter.format(count)}
                  <span className={`ml-2 text-xs font-medium ${segment.text}`}>{percentage}%</span>
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryBreakdownCard({ categories }) {
  const maximumCount = Math.max(1, ...categories.map(({ count }) => count));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Products by category</CardTitle>
        <CardDescription>Inventory count and recorded purchase value.</CardDescription>
      </CardHeader>
      <CardContent>
        {categories.length > 0 ? (
          <ul className="space-y-4">
            {categories.map((category) => (
              <li key={category.category}>
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {category.category}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    {numberFormatter.format(category.count)} · {formatIndianCurrency(category.totalValue)}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${(category.count / maximumCount) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">Category data will appear when products are added.</p>
        )}
      </CardContent>
    </Card>
  );
}

function UpcomingExpiriesCard({ products }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Upcoming warranty expiries</CardTitle>
          <CardDescription>Your nearest unexpired warranties.</CardDescription>
        </div>
        <CalendarDays aria-hidden="true" className="mt-1 size-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
      </CardHeader>
      <CardContent>
        {products.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {products.map((product) => (
              <li key={product._id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link
                    to={`/products/${product._id}`}
                    className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-300"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    {[product.brand, product.category].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Expires {formatDisplayDate(product.expiryDate)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <StatusBadge status={product.warrantyStatus.status} />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {formatDaysRemaining(product.warrantyStatus.daysRemaining)}
                  </span>
                  <Link
                    to={`/claim/${product._id}`}
                    aria-label={`Prepare a claim for ${product.name}`}
                    className="inline-flex size-8 items-center justify-center rounded-lg text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950"
                  >
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="No upcoming expiries"
            description="Unexpired products will appear here, ordered by their expiry date."
          />
        )}
      </CardContent>
    </Card>
  );
}

function RecentActivityCard({ documents }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent document activity</CardTitle>
        <CardDescription>Latest records added to your document vault.</CardDescription>
      </CardHeader>
      <CardContent>
        {documents.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {documents.map((document) => {
              const product = document.productId && typeof document.productId === 'object'
                ? document.productId
                : null;
              return (
                <li key={document._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    {document.mimeType?.startsWith('image/') ? (
                      <ImageIcon aria-hidden="true" className="size-4" />
                    ) : (
                      <ReceiptText aria-hidden="true" className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {document.fileName}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {document.documentType} · {product?.name || 'Product'} · {formatDisplayDate(document.createdAt)}
                    </p>
                  </div>
                  {product?._id && (
                    <Link
                      to={`/products/${product._id}`}
                      aria-label={`View ${product.name}`}
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
                    >
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Receipts and warranty cards you upload will show up here."
          />
        )}
      </CardContent>
    </Card>
  );
}

function RecentlyAddedCard({ products }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Recently added</CardTitle>
          <CardDescription>Your latest products.</CardDescription>
        </div>
        <ChartNoAxesColumnIncreasing aria-hidden="true" className="mt-1 size-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
      </CardHeader>
      <CardContent>
        {products.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {products.map((product) => (
              <li key={product._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <ProductImage
                  src={product.productImageUrl}
                  documentId={product.productImageDocumentId}
                  alt={`${product.name} product photo`}
                  className="size-9 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${product._id}`}
                    className="block truncate text-sm font-semibold text-slate-800 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-300"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    {product.brand || product.category} · Added {formatDisplayDate(product.createdAt)}
                  </p>
                </div>
                <StatusBadge status={product.warrantyStatus.status} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Package}
            title="No products added"
            description="Newly added products will appear here."
          />
        )}
      </CardContent>
    </Card>
  );
}

function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getDashboardStats({ signal: controller.signal })
      .then((result) => {
        if (
          !Number.isSafeInteger(result?.totalProducts) ||
          !Array.isArray(result.categoryStats) ||
          !Array.isArray(result.upcomingExpiries) ||
          !Array.isArray(result.recentlyAdded) ||
          !Array.isArray(result.recentDocuments)
        ) {
          throw new Error('The dashboard response was incomplete.');
        }
        setStats(result);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setStats(null);
          setError(requestError.response?.data?.message || requestError.message || 'We could not load your dashboard.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [reloadKey]);

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          icon={CircleAlert}
          title="Dashboard unavailable"
          description={error || 'We could not load your dashboard right now.'}
          action={
            <Button
              onClick={() => {
                setIsLoading(true);
                setError('');
                setReloadKey((key) => key + 1);
              }}
            >
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  const metrics = [
    { title: 'Total products', value: numberFormatter.format(stats.totalProducts), caption: 'In your warranty vault', icon: Package, color: 'indigo' },
    { title: 'Active warranties', value: numberFormatter.format(stats.activeCount), caption: 'Currently covered', icon: ShieldCheck, color: 'emerald' },
    { title: 'Expiring soon', value: numberFormatter.format(stats.expiringSoonCount), caption: 'Review these warranties', icon: Clock3, color: 'amber' },
    { title: 'Expired warranties', value: numberFormatter.format(stats.expiredCount), caption: 'Coverage has ended', icon: CircleAlert, color: 'rose' },
    { title: 'Protected asset value', value: formatIndianCurrency(stats.protectedAssetValue), caption: 'Active or expiring coverage', icon: IndianRupee, color: 'violet' },
  ];

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Your overview</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Welcome back, {user?.name || 'there'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Keep your products, warranty coverage, and important documents in view.
          </p>
        </div>
        <Button
          leftIcon={<Plus aria-hidden="true" className="size-4" />}
          onClick={() => navigate('/products/new')}
        >
          Add Product
        </Button>
      </header>

      {stats.totalProducts === 0 ? (
        <OnboardingCard onAddProduct={() => navigate('/products/new')} />
      ) : (
        <>
          <section aria-label="Warranty and asset summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {metrics.map((metric) => <MetricCard key={metric.title} {...metric} />)}
          </section>

          <section aria-label="Warranty analytics" className="grid gap-5 lg:grid-cols-2">
            <WarrantyHealthCard stats={stats} />
            <CategoryBreakdownCard categories={stats.categoryStats} />
          </section>

          <section aria-label="Recent warranty activity" className="grid gap-5 xl:grid-cols-2">
            <UpcomingExpiriesCard products={stats.upcomingExpiries} />
            <div className="grid content-start gap-5">
              <RecentActivityCard documents={stats.recentDocuments} />
              <RecentlyAddedCard products={stats.recentlyAdded} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default DashboardPage;
