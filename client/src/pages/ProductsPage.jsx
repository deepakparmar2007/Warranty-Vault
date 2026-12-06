import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import ProductImage from '../components/products/ProductImage.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { PRODUCT_CATEGORIES } from '../utils/constants.js';
import {
  formatDaysRemaining,
  formatDisplayDate,
  formatIndianCurrency,
} from '../utils/warrantyHelpers.js';
import { getProducts } from '../services/productService.js';

const STATUSES = ['All', 'Active', 'Expiring Soon', 'Expired'];
const SORT_OPTIONS = [
  { value: 'expiryAsc', label: 'Expiry: Soonest First' },
  { value: 'expiryDesc', label: 'Expiry: Latest First' },
  { value: 'newest', label: 'Recently Added' },
  { value: 'priceDesc', label: 'Price: High to Low' },
];

function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 0, limit: 12 });
  const [loadedRequestKey, setLoadedRequestKey] = useState(null);
  const [requestError, setRequestError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const search = searchParams.get('search') || '';
  const categoryParam = searchParams.get('category') || 'All';
  const category = PRODUCT_CATEGORIES.includes(categoryParam) ? categoryParam : 'All';
  const statusParam = searchParams.get('status') || 'All';
  const status = STATUSES.includes(statusParam) ? statusParam : 'All';
  const sortParam = searchParams.get('sort') || 'expiryAsc';
  const sort = SORT_OPTIONS.some((option) => option.value === sortParam) ? sortParam : 'expiryAsc';
  const pageParam = Number(searchParams.get('page') || 1);
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const debouncedSearch = useDebounce(search, 350);
  const requestKey = JSON.stringify([search, debouncedSearch, category, status, sort, page, reloadKey]);
  const loading = search !== debouncedSearch || loadedRequestKey !== requestKey;
  const loadError = requestError?.key === requestKey ? requestError.message : '';

  useEffect(() => {
    if (search !== debouncedSearch) {
      return undefined;
    }

    const controller = new AbortController();

    getProducts(
      {
        search: debouncedSearch.trim() || undefined,
        category: category === 'All' ? undefined : category,
        status: status === 'All' ? undefined : status,
        sort,
        page,
      },
      { signal: controller.signal },
    )
      .then((result) => {
        setProducts(result.products);
        setPagination(result.pagination);
        setRequestError(null);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setProducts([]);
          setPagination({ total: 0, page: 1, pages: 0, limit: 12 });
          setRequestError({
            key: requestKey,
            message: error.response?.data?.message || 'We could not load your products.',
          });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadedRequestKey(requestKey);
        }
      });

    return () => controller.abort();
  }, [category, debouncedSearch, page, reloadKey, requestKey, search, sort, status]);

  function updateParam(key, value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value === '' || value === 'All' || (key === 'sort' && value === 'expiryAsc') || (key === 'page' && value === 1)) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }

      if (key !== 'page') {
        next.delete('page');
      }
      return next;
    }, { replace: true });
  }

  function resetFilters() {
    setSearchParams({}, { replace: true });
  }

  const hasActiveFilters =
    search.trim() !== '' ||
    category !== 'All' ||
    status !== 'All' ||
    sort !== 'expiryAsc';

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
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(16rem,1.5fr)_minmax(12rem,1fr)_minmax(13rem,1fr)]">
          <Input
            label="Search products"
            placeholder="Name, brand, seller, invoice, or serial..."
            leftIcon={<Search aria-hidden="true" className="size-4" />}
            value={search}
            maxLength={100}
            onChange={(event) => updateParam('search', event.target.value)}
          />
          <Select
            label="Category"
            placeholder=""
            value={category}
            onChange={(event) => updateParam('category', event.target.value)}
            options={[
              { value: 'All', label: 'All categories' },
              ...PRODUCT_CATEGORIES,
            ]}
          />
          <Select
            label="Sort by"
            placeholder=""
            value={sort}
            onChange={(event) => updateParam('sort', event.target.value)}
            options={SORT_OPTIONS}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by warranty status">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Status</span>
            {STATUSES.map((statusOption) => {
              const isSelected = status === statusOption;
              return (
                <button
                  key={statusOption}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateParam('status', statusOption)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {statusOption}
                </button>
              );
            })}
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear Filters
            </Button>
          )}
        </div>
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
          title={hasActiveFilters ? 'No products match your current filters' : 'No products added yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or filters to find another product.'
              : 'Add a product and its purchase details to start tracking warranty coverage.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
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
                  <div className="flex min-w-0 items-center gap-3">
                    <ProductImage
                      src={product.productImageUrl}
                      documentId={product.productImageDocumentId}
                      alt={`${product.name} product photo`}
                      className="size-14"
                    />
                    <div className="min-w-0">
                      <CardTitle className="truncate">{product.name}</CardTitle>
                      <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
                        {product.brand || 'Brand not provided'}
                      </p>
                    </div>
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
                      Prepare Claim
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
                  onClick={() => updateParam('page', pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => updateParam('page', pagination.page + 1)}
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
