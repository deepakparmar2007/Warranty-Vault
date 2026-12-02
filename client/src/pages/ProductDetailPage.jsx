import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  Copy,
  FileText,
  Pencil,
  ShieldCheck,
  Trash2,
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
  Modal,
  Skeleton,
  StatusBadge,
} from '../components/ui/index.js';
import { deleteProduct, getProductById } from '../services/productService.js';
import {
  formatDaysRemaining,
  formatDisplayDate,
  formatIndianCurrency,
} from '../utils/warrantyHelpers.js';

const progressColors = {
  Active: 'bg-emerald-500',
  'Expiring Soon': 'bg-amber-500',
  Expired: 'bg-rose-500',
};

function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [productResult, setProductResult] = useState({
    id: null,
    product: null,
    documents: [],
    error: '',
  });
  const loading = productResult.id !== id;
  const currentResult = productResult.id === id ? productResult : null;
  const product = currentResult?.product || null;
  const documents = currentResult?.documents || [];
  const loadError = currentResult?.error || '';
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    getProductById(id, { signal: controller.signal })
      .then((result) => {
        setProductResult({
          id,
          product: result.product,
          documents: result.documents,
          error: '',
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setProductResult({
            id,
            product: null,
            documents: [],
            error: error.response?.data?.message || 'We could not load this product.',
          });
        }
      });

    return () => controller.abort();
  }, [id]);

  const closeDeleteModal = useCallback(() => setIsDeleteModalOpen(false), []);

  async function copyValue(value, label) {
    if (!navigator.clipboard?.writeText) {
      toast.error('Clipboard access is not available in this browser.');
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`);
    } catch {
      toast.error(`Could not copy the ${label.toLowerCase()}.`);
    }
  }

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await deleteProduct(id);
      toast.success('Product deleted.');
      navigate('/products', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'We could not delete this product.');
    } finally {
      setIsDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-7 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-7 w-64" />
            <Skeleton className="mt-3 h-4 w-80 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-5">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Product not found"
        description={loadError || 'This product may have been removed or is not available in your vault.'}
        action={
          <Button variant="outline" onClick={() => navigate('/products')}>
            Back to products
          </Button>
        }
      />
    );
  }

  const warrantyStatus = product.warrantyStatus;
  const status = warrantyStatus.status;
  const progress = Math.min(100, Math.max(0, warrantyStatus.elapsedPercentage || 0));
  const progressColor = progressColors[status] || progressColors.Expired;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to products
      </Link>

      <Card>
        <CardHeader className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle className="text-2xl sm:text-3xl">{product.name}</CardTitle>
              <StatusBadge status={status} />
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {[product.brand, product.category].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Pencil aria-hidden="true" className="size-4" />}
              onClick={() => navigate(`/products/${id}/edit`)}
            >
              Edit Product
            </Button>
            <Button
              size="sm"
              leftIcon={<ShieldCheck aria-hidden="true" className="size-4" />}
              onClick={() => navigate(`/claim/${id}`)}
            >
              Prepare Claim
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 aria-hidden="true" className="size-4" />}
              onClick={() => setIsDeleteModalOpen(true)}
            >
              Delete
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-7">
          <section
            aria-labelledby="warranty-timeline-title"
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 sm:p-5"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="warranty-timeline-title" className="font-semibold text-slate-900 dark:text-white">
                  Warranty timeline
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {formatDaysRemaining(warrantyStatus.daysRemaining)}
                </p>
              </div>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {Math.round(progress)}% elapsed
              </span>
            </div>

            <div className="relative mb-8 mt-7">
              <div
                role="progressbar"
                aria-label="Warranty period elapsed"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              >
                <div className={`h-full rounded-full transition-[width] ${progressColor}`} style={{ width: `${progress}%` }} />
              </div>
              <span
                className="absolute top-0 size-3.5 -translate-x-1/2 -translate-y-0.5 rounded-full border-2 border-white bg-slate-700 shadow dark:border-slate-950 dark:bg-slate-200"
                style={{ left: `${progress}%` }}
                aria-hidden="true"
              />
              <span
                className="absolute top-5 -translate-x-1/2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                style={{ left: `${progress}%` }}
              >
                Today
              </span>
            </div>

            <div className="flex items-start justify-between gap-4 text-xs sm:text-sm">
              <div>
                <p className="font-medium text-slate-500 dark:text-slate-400">Purchase date</p>
                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                  {formatDisplayDate(product.purchaseDate)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium text-slate-500 dark:text-slate-400">Expiry date</p>
                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                  {formatDisplayDate(product.expiryDate)}
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="product-metadata-title">
            <h2 id="product-metadata-title" className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              Product & purchase details
            </h2>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Brand / Manufacturer</dt>
                <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{product.brand || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Seller / Store</dt>
                <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{product.seller || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Purchase price</dt>
                <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {formatIndianCurrency(product.purchasePrice ?? 0)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Warranty term</dt>
                <dd className="mt-1 text-sm font-medium capitalize text-slate-800 dark:text-slate-200">
                  {product.warrantyDuration}{' '}
                  {product.warrantyDuration === 1
                    ? product.warrantyUnit.slice(0, -1)
                    : product.warrantyUnit}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Serial number</dt>
                <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  <span className="break-all">{product.serialNumber || 'Not provided'}</span>
                  {product.serialNumber && (
                    <button
                      type="button"
                      aria-label="Copy serial number"
                      onClick={() => copyValue(product.serialNumber, 'Serial number')}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
                    >
                      <Copy aria-hidden="true" className="size-4" />
                    </button>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Invoice number</dt>
                <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  <span className="break-all">{product.invoiceNumber || 'Not provided'}</span>
                  {product.invoiceNumber && (
                    <button
                      type="button"
                      aria-label="Copy invoice number"
                      onClick={() => copyValue(product.invoiceNumber, 'Invoice number')}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
                    >
                      <Copy aria-hidden="true" className="size-4" />
                    </button>
                  )}
                </dd>
              </div>
              {product.description && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Notes</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {product.description}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Document Vault</CardTitle>
          <CardDescription>
            Documents associated with this product will be kept together here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.map((document) => (
                <li key={document._id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                      <FileText aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {document.fileName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {document.documentType} · Added {formatDisplayDate(document.createdAt)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={document.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                  >
                    Open document
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={FileText}
              title="No documents attached yet"
              description="Receipts, invoices, warranty cards, and product photos can be attached here when document upload is available."
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
        <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
        Warranty calculations are based on the purchase date and warranty term you provided.
      </div>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete this product?"
        description={`This will remove ${product.name} and its associated document records from your vault. This action cannot be undone.`}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={closeDeleteModal} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            leftIcon={<Trash2 aria-hidden="true" className="size-4" />}
            isLoading={isDeleting}
            onClick={confirmDelete}
          >
            Delete product
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default ProductDetailPage;
