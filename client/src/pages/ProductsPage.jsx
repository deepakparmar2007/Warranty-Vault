import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, CircleAlert, PackagePlus, Search, Tag } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
  StatusBadge,
} from '../components/ui/index.js';
import { PRODUCT_CATEGORIES } from '../utils/constants.js';
import {
  formatDaysRemaining,
  formatDisplayDate,
  formatIndianCurrency,
} from '../utils/warrantyHelpers.js';
import { getProducts } from '../services/productService.js';

function ProductsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    status: 'All',
    sort: 'expiryAsc',
    page: 1,
  });
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 0, limit: 12 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setLoading(true);
      setLoadError('');

      try {
        const result = await getProducts(
          {
            ...filters,
            search: filters.search.trim() || undefined,
          },
          { signal: controller.signal },
        );
        setProducts(result.products);
        setPagination(result.pagination);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.response?.data?.message || 'We could not load your products.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [filters, reloadKey]);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  function resetFilters() {
    setFilters({
      search: '',
      category: 'All',
      status: 'All',
      sort: 'expiryAsc',
      page: 1,
    });
  }

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.category !== 'All' ||
    filters.status !== 'All' ||
    filters.sort !== 'expiryAsc';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-brand-navy dark:text-white sm:text-3xl">
              My Products
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-sm font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {pagination.total}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Keep purchase records and warranty dates together in your private vault.
          </p>
        </div>
        <Button
          leftIcon={<PackagePlus aria-hidden="true" className="size-4" />}
          onClick={() => navigate('/products/new')}
        >
          Add Product
        </Button>
      </header>

      <section
        aria-label="Product filters"
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Input
          label="Search products"
          placeholder="Name, brand, seller, serial..."
          leftIcon={<Search aria-hidden="true" className="size-4" />}
          value={filters.search}
          onChange={(event) => updateFilter('search', event.target.value)}
        />
        <Select
          label="Category"
          placeholder=""
          value={filters.category}
          onChange={(event) => updateFilter('category', event.target.value)}
          options={[
            { value: 'All', label: 'All categories' },
            ...PRODUCT_CATEGORIES,
          ]}
        />
        <Select
          label="Warranty status"
          placeholder=""
          value={filters.status}
          onChange={(event) => updateFilter('status', event.target.value)}
          options={['All', 'Active', 'Expiring Soon', 'Expired'].map((status) => ({
            value: status,
            label: status === 'All' ? 'All statuses' : status,
          }))}
        />
        <Select
          label="Sort by"
          placeholder=""
          value={filters.sort}
          onChange={(event) => updateFilter('sort', event.target.value)}
          options={[
            { value: 'expiryAsc', label: 'Expiry date: soonest' },
            { value: 'expiryDesc', label: 'Expiry date: latest' },
            { value: 'newest', label: 'Recently added' },
            { value: 'priceDesc', label: 'Price: high to low' },
          ]}
        />
      </section>

      {loadError ? (
        <EmptyState
          icon={CircleAlert}
          title="Products could not be loaded"
          description={loadError}
          action={
            <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          }
        />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => <SkeletonCard key={index} />)}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={PackagePlus}
          title={hasActiveFilters ? 'No matching products' : 'Your vault is ready'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or filters to find another product.'
              : 'Add a product and its purchase details to start tracking warranty coverage.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => navigate('/products/new')}>Add your first product</Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <Card key={product._id} className="flex h-full flex-col transition-shadow hover:shadow-md">
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-4">
                  <div className="min-w-0">
                    <CardTitle className="truncate">{product.name}</CardTitle>
                    <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
                      {product.brand || 'Brand not provided'}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Tag aria-hidden="true" className="size-3" />
                    {product.category}
                  </span>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col">
                  <StatusBadge
                    status={product.warrantyStatus.status}
                    className="self-start"
                  />
                  <dl className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Purchased</dt>
                      <dd className="mt-1 font-medium text-slate-700 dark:text-slate-200">
                        {formatDisplayDate(product.purchaseDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Expires</dt>
                      <dd className="mt-1 font-medium text-slate-700 dark:text-slate-200">
                        {formatDisplayDate(product.expiryDate)}
                      </dd>
                    </div>
                    <div className="col-span-2 flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-slate-400" />
                      <span>{formatDaysRemaining(product.warrantyStatus.daysRemaining)}</span>
                    </div>
                    <div className="col-span-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Purchase price</dt>
                      <dd className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                        {formatIndianCurrency(product.purchasePrice ?? 0)}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex items-center gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <Link
                      to={`/products/${product._id}`}
                      className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                    >
                      View details
                    </Link>
                    <Link
                      to={`/claim/${product._id}`}
                      className="text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    >
                      Claim view
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {pagination.pages > 1 && (
            <nav aria-label="Product pages" className="flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default ProductsPage;
