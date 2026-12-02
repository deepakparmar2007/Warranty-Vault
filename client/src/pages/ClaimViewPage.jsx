import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CircleAlert,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Printer,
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
  Modal,
  Skeleton,
  StatusBadge,
} from '../components/ui/index.js';
import { useAuth } from '../context/useAuth.js';
import { getDocumentAccess } from '../services/documentService.js';
import { getProductById } from '../services/productService.js';
import {
  formatDaysRemaining,
  formatDisplayDate,
  formatIndianCurrency,
} from '../utils/warrantyHelpers.js';

const statusStyles = {
  Active: {
    icon: ShieldCheck,
    title: 'Warranty coverage is active',
    description: 'The recorded warranty period currently covers this product.',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100',
  },
  'Expiring Soon': {
    icon: Clock3,
    title: 'Warranty expires soon - act fast',
    description: 'Review your documents and contact the service center promptly.',
    classes: 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100',
  },
  Expired: {
    icon: CircleAlert,
    title: 'Recorded warranty period has expired',
    description: 'Coverage is based on the dates you entered; contact the manufacturer to confirm service options.',
    classes: 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-100',
  },
};

function ClaimField({ label, value, onCopy }) {
  const displayValue = value === null || value === undefined || value === '' ? 'Not provided' : value;

  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
        <span className="min-w-0 flex-1 break-words">{displayValue}</span>
        {value !== null && value !== undefined && value !== '' && (
          <button
            type="button"
            aria-label={`Copy ${label}`}
            onClick={() => onCopy(String(value), label)}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
          >
            <Copy aria-hidden="true" className="size-4" />
          </button>
        )}
      </dd>
    </div>
  );
}

function ChecklistItem({ label, complete }) {
  return (
    <li className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <span
        className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full ${
          complete
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
        }`}
      >
        {complete ? <Check aria-hidden="true" className="size-3.5" /> : <CircleAlert aria-hidden="true" className="size-3.5" />}
      </span>
      <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
    </li>
  );
}

function ClaimViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [result, setResult] = useState({ id: null, product: null, documents: [], error: '' });
  const [previewDocument, setPreviewDocument] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const closePreview = useCallback(() => setPreviewDocument(null), []);
  const loading = result.id !== id;
  const currentResult = result.id === id ? result : null;
  const product = currentResult?.product || null;
  const documents = currentResult?.documents || [];
  const loadError = currentResult?.error || '';

  useEffect(() => {
    const controller = new AbortController();
    getProductById(id, { signal: controller.signal })
      .then((response) => {
        setResult({
          id,
          product: response.product,
          documents: Array.isArray(response.documents) ? response.documents : [],
          error: '',
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            id,
            product: null,
            documents: [],
            error: error.response?.data?.message || 'We could not load this product.',
          });
        }
      });

    return () => controller.abort();
  }, [id]);

  async function copyValue(value, label) {
    if (!navigator.clipboard?.writeText) {
      toast.error('Clipboard access is not available in this browser.');
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}.`);
    }
  }

  async function previewDocumentFile(document) {
    try {
      const response = await getDocumentAccess(document._id);
      setPreviewDocument(response.document);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Document preview is unavailable.');
    }
  }

  async function openDocumentFile(document) {
    const documentWindow = window.open('about:blank', '_blank');
    if (!documentWindow) {
      toast.error('Allow pop-ups to open the secure document link.');
      return;
    }
    documentWindow.opener = null;

    try {
      const response = await getDocumentAccess(document._id);
      documentWindow.location.replace(response.document.fileUrl);
    } catch (error) {
      documentWindow.close();
      toast.error(error.response?.data?.message || 'Document download is unavailable.');
    }
  }

  async function downloadClaimPacket() {
    setIsGeneratingPdf(true);
    try {
      const { generateClaimSummaryPDF } = await import('../utils/claimPdfGenerator.js');
      const currentDocuments = await Promise.all(
        documents.map(async (document) => {
          const response = await getDocumentAccess(document._id);
          return response.document;
        }),
      );
      generateClaimSummaryPDF({ user, product, documents: currentDocuments });
      toast.success('Claim summary packet downloaded.');
    } catch (error) {
      toast.error(error.message || 'The claim summary packet could not be generated.');
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <Skeleton className="h-7 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-7 w-72 max-w-full" />
            <Skeleton className="mt-3 h-4 w-96 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-5">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-36 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Claim details unavailable"
        description={loadError || 'This product may have been removed or is no longer available.'}
        action={
          <Button variant="outline" onClick={() => navigate('/products')}>
            Back to products
          </Button>
        }
      />
    );
  }

  const warrantyStatus = product.warrantyStatus;
  const status = warrantyStatus?.status || 'Expired';
  const banner = statusStyles[status] || statusStyles.Expired;
  const BannerIcon = banner.icon;
  const hasReceiptOrWarrantyCard = documents.some(
    (document) => document.documentType === 'Receipt' || document.documentType === 'Warranty Card',
  );
  const checklist = [
    { label: 'Serial number recorded', complete: Boolean(product.serialNumber?.trim()) },
    { label: 'Invoice number recorded', complete: Boolean(product.invoiceNumber?.trim()) },
    { label: 'Purchase date recorded', complete: Boolean(product.purchaseDate) },
    { label: 'At least one receipt or warranty card uploaded', complete: hasReceiptOrWarrantyCard },
  ];
  const completedItems = checklist.filter((item) => item.complete).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6 print:max-w-none print:space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to={`/products/${id}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to product
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button
            isLoading={isGeneratingPdf}
            leftIcon={<Download aria-hidden="true" className="size-4" />}
            onClick={downloadClaimPacket}
          >
            Download Claim Summary PDF
          </Button>
          <Button
            variant="outline"
            leftIcon={<Printer aria-hidden="true" className="size-4" />}
            onClick={() => window.print()}
          >
            Print Packet
          </Button>
        </div>
      </div>

      <header className="print:break-inside-avoid">
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 print:text-slate-600">
          Service-Center Claim Readiness View
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl print:text-black">
          {product.name}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 print:text-slate-700">
          Review your recorded product details and supporting documents before contacting the service center.
        </p>
      </header>

      <section
        role="status"
        className={`flex items-start gap-4 rounded-xl border p-5 print:break-inside-avoid ${banner.classes}`}
      >
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/70 dark:bg-black/10">
          <BannerIcon aria-hidden="true" className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{banner.title}</h2>
            <StatusBadge status={status} />
          </div>
          <p className="mt-1 text-sm opacity-90">{banner.description}</p>
          {Number.isSafeInteger(warrantyStatus?.daysRemaining) && (
            <p className="mt-2 text-sm font-semibold">
              {formatDaysRemaining(warrantyStatus.daysRemaining)}
              {' · Expires '}
              {formatDisplayDate(product.expiryDate)}
            </p>
          )}
        </div>
      </section>

      <Card className="print:break-inside-avoid print:shadow-none">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Claim readiness checklist</CardTitle>
            <CardDescription>
              {completedItems} of {checklist.length} recommended details are ready.
            </CardDescription>
          </div>
          <span className={`text-sm font-semibold ${completedItems === checklist.length ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
            {completedItems === checklist.length ? 'Ready to review' : `${checklist.length - completedItems} item${checklist.length - completedItems === 1 ? '' : 's'} missing`}
          </span>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2">
            {checklist.map((item) => <ChecklistItem key={item.label} {...item} />)}
          </ul>
        </CardContent>
      </Card>

      <Card className="print:break-inside-avoid print:shadow-none">
        <CardHeader>
          <CardTitle>Product & purchase details</CardTitle>
          <CardDescription>Copy a value when the service center asks for it.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <ClaimField label="Product name" value={product.name} onCopy={copyValue} />
            <ClaimField label="Category" value={product.category} onCopy={copyValue} />
            <ClaimField label="Brand / Manufacturer" value={product.brand} onCopy={copyValue} />
            <ClaimField label="Seller / Store" value={product.seller} onCopy={copyValue} />
            <ClaimField
              label="Purchase date"
              value={formatDisplayDate(product.purchaseDate)}
              onCopy={copyValue}
            />
            <ClaimField
              label="Purchase price"
              value={formatIndianCurrency(product.purchasePrice ?? 0)}
              onCopy={copyValue}
            />
            <ClaimField label="Invoice number" value={product.invoiceNumber} onCopy={copyValue} />
            <ClaimField label="Serial number" value={product.serialNumber} onCopy={copyValue} />
            <ClaimField
              label="Warranty period"
              value={`${product.warrantyDuration} ${product.warrantyUnit}`}
              onCopy={copyValue}
            />
            <ClaimField
              label="Calculated expiry date"
              value={formatDisplayDate(product.expiryDate)}
              onCopy={copyValue}
            />
          </dl>
          {product.description && (
            <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                {product.description}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="print:break-inside-avoid print:shadow-none">
        <CardHeader>
          <CardTitle>Attached supporting documents</CardTitle>
          <CardDescription>
            Receipts and warranty cards are useful when reviewing a service request.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.map((document) => (
                <li key={document._id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {document.mimeType?.startsWith('image/') ? (
                        <ImageIcon aria-hidden="true" className="size-5" />
                      ) : (
                        <FileText aria-hidden="true" className="size-5" />
                      )}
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
                  <div className="flex shrink-0 items-center gap-2 print:hidden">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => previewDocumentFile(document)}
                    >
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Download aria-hidden="true" className="size-4" />}
                      onClick={() => openDocumentFile(document)}
                    >
                      Download
                    </Button>
                    <a
                      href={document.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${document.fileName} in a new tab`}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ExternalLink aria-hidden="true" className="size-4" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={FileText}
              title="No supporting documents attached"
              description="Add a receipt or warranty card to help complete your service-center checklist."
              action={
                <Button variant="outline" onClick={() => navigate(`/products/${id}`)}>
                  Add documents
                </Button>
              }
            />
          )}
        </CardContent>
      </Card>

      <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 print:break-inside-avoid">
        This packet organizes information you entered and documents you uploaded. It does not submit a claim to a manufacturer or guarantee claim eligibility.
      </p>

      <Modal
        isOpen={Boolean(previewDocument)}
        onClose={closePreview}
        title={previewDocument?.fileName || 'Document preview'}
        description={previewDocument?.documentType}
      >
        {previewDocument && (
          <div className="space-y-4">
            {previewDocument.mimeType?.startsWith('image/') ? (
              <img
                src={previewDocument.fileUrl}
                alt={previewDocument.fileName}
                className="mx-auto max-h-[65vh] max-w-full rounded-lg object-contain"
              />
            ) : (
              <iframe
                src={previewDocument.fileUrl}
                title={`Preview of ${previewDocument.fileName}`}
                className="h-[65vh] w-full rounded-lg border border-slate-200 dark:border-slate-700"
              />
            )}
            <a
              href={previewDocument.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400"
            >
              Open in New Tab
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default ClaimViewPage;
