import { useCallback, useState } from 'react';
import {
  CalendarDays,
  Download,
  FileImage,
  FileText,
  LoaderCircle,
  Trash2,
  UploadCloud,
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
  Select,
} from '../ui/index.js';
import { DOCUMENT_TYPES } from '../../utils/constants.js';
import { formatDisplayDate } from '../../utils/warrantyHelpers.js';
import {
  deleteDocument,
  getDocumentAccess,
  uploadDocument,
} from '../../services/documentService.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const FILE_TYPES_BY_EXTENSION = new Map([
  ['.pdf', new Set(['application/pdf'])],
  ['.jpg', new Set(['image/jpeg', 'image/jpg'])],
  ['.jpeg', new Set(['image/jpeg', 'image/jpg'])],
  ['.png', new Set(['image/png'])],
]);
const ACCEPTED_FILES = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/jpg,image/png';

function isAllowedFile(file) {
  const extension = file.name.match(/\.[^.]+$/)?.[0].toLowerCase();
  return FILE_TYPES_BY_EXTENSION.get(extension)?.has(file.type.toLowerCase()) ?? false;
}

function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function DocumentVaultSection({ productId, documents = [], onDocumentsChange }) {
  const [documentType, setDocumentType] = useState('Receipt');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [documentToDelete, setDocumentToDelete] = useState(null);
  const [deletingDocumentId, setDeletingDocumentId] = useState(null);
  const storedDocuments = Array.isArray(documents) ? documents : [];
  const isBusy = isUploading || Boolean(deletingDocumentId);

  const closePreview = useCallback(() => setPreviewDocument(null), []);
  const closeDelete = useCallback(() => setDocumentToDelete(null), []);

  async function handleUpload(file) {
    if (isBusy) {
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('File size exceeds the 5 MB limit.');
      return;
    }
    if (!isAllowedFile(file)) {
      toast.error('Choose a PDF, JPG, JPEG, or PNG file.');
      return;
    }
    if (file.size === 0) {
      toast.error('This file is empty. Choose another document.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    setIsUploading(true);
    setUploadName(file.name);
    setUploadProgress(0);

    try {
      const result = await uploadDocument(productId, formData, (event) => {
        const total = event.total || file.size;
        setUploadProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
      });
      if (!result.document?._id) {
        throw new Error('The server did not return the uploaded document.');
      }

      onDocumentsChange([result.document, ...storedDocuments]);
      setUploadProgress(100);
      toast.success('Document uploaded.');
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Document upload failed.');
    } finally {
      setIsUploading(false);
      setUploadName('');
    }
  }

  function handleFileInput(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleUpload(file);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleUpload(file);
    }
  }

  async function handlePreview(document) {
    try {
      const result = await getDocumentAccess(document._id);
      setPreviewDocument(result.document);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Document preview is unavailable.');
    }
  }

  async function handleDownload(document) {
    const downloadWindow = window.open('about:blank', '_blank');
    if (!downloadWindow) {
      toast.error('Allow pop-ups to open the secure document link.');
      return;
    }
    downloadWindow.opener = null;

    try {
      const result = await getDocumentAccess(document._id);
      downloadWindow.location.replace(result.document.fileUrl);
    } catch (error) {
      downloadWindow.close();
      toast.error(error.response?.data?.message || 'Document download is unavailable.');
    }
  }

  async function handleDelete() {
    if (!documentToDelete) {
      return;
    }

    setDeletingDocumentId(documentToDelete._id);
    try {
      await deleteDocument(documentToDelete._id);
      onDocumentsChange(storedDocuments.filter((document) => document._id !== documentToDelete._id));
      toast.success('Document deleted.');
      setDocumentToDelete(null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Document could not be deleted.');
    } finally {
      setDeletingDocumentId(null);
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Document Vault</CardTitle>
          <CardDescription>
            Keep receipts, invoices, warranty cards, and product photos with this product.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_15rem]">
            <div>
              <label
                htmlFor="document-type"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Document type
              </label>
              <Select
                id="document-type"
                aria-label="Document type"
                placeholder=""
                options={DOCUMENT_TYPES}
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value)}
                disabled={isBusy}
              />
            </div>
            <div className="flex items-end text-xs leading-5 text-slate-500 dark:text-slate-400">
              PDF, JPG, JPEG, or PNG · Maximum file size 5 MB
            </div>
          </div>

          <label
            htmlFor="document-file-input"
            onDragEnter={(event) => {
              event.preventDefault();
              if (!isBusy) setIsDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (event.currentTarget === event.target) setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-6 text-center transition-colors ${
              isBusy
                ? 'cursor-not-allowed opacity-60'
                : isDragging
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                  : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:bg-indigo-950/30'
            }`}
          >
            <input
              id="document-file-input"
              type="file"
              accept={ACCEPTED_FILES}
              className="sr-only"
              onChange={handleFileInput}
              disabled={isBusy}
            />
            {isUploading ? (
              <>
                <LoaderCircle aria-hidden="true" className="size-7 animate-spin text-indigo-600 dark:text-indigo-300" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Uploading {uploadName}
                </p>
                <div
                  role="progressbar"
                  aria-label="Document upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress}
                  className="mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                >
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-[width]"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">{uploadProgress}%</span>
              </>
            ) : (
              <>
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <UploadCloud aria-hidden="true" className="size-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Drop a document here or <span className="text-indigo-600 dark:text-indigo-400">browse files</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Your file is sent directly to secure cloud storage.
                </p>
              </>
            )}
          </label>

          {storedDocuments.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {storedDocuments.map((document) => {
                const isPdf =
                  document.mimeType === 'application/pdf' ||
                  document.fileName.toLowerCase().endsWith('.pdf');
                const FileIcon = isPdf ? FileText : FileImage;

                return (
                  <article
                    key={document._id}
                    className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                        <FileIcon aria-hidden="true" className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {document.fileName}
                        </p>
                        <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {document.documentType}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{formatFileSize(document.fileSize)}</span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays aria-hidden="true" className="size-3.5" />
                        {formatDisplayDate(document.createdAt)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<FileText aria-hidden="true" className="size-3.5" />}
                        onClick={() => handlePreview(document)}
                      >
                        Preview
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Download aria-hidden="true" className="size-3.5" />}
                        onClick={() => handleDownload(document)}
                      >
                        Download
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:text-rose-700 dark:text-rose-400"
                        leftIcon={<Trash2 aria-hidden="true" className="size-3.5" />}
                        onClick={() => setDocumentToDelete(document)}
                      >
                        Delete
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No documents attached yet"
              description="Upload a receipt, invoice, warranty card, or product photo to keep it with this product."
            />
          )}
        </CardContent>
      </Card>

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
              className="inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              Open in New Tab
            </a>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(documentToDelete)}
        onClose={closeDelete}
        title="Delete this document?"
        description={
          documentToDelete
            ? `${documentToDelete.fileName} will be removed from this product and cloud storage.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={closeDelete} disabled={Boolean(deletingDocumentId)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            leftIcon={<Trash2 aria-hidden="true" className="size-4" />}
            isLoading={Boolean(deletingDocumentId)}
            onClick={handleDelete}
          >
            Delete document
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default DocumentVaultSection;
