import { useState } from 'react';
import { Package } from 'lucide-react';
import { getDocumentAccess } from '../../services/documentService.js';

function ProductImage({ src, documentId, alt, className = '' }) {
  const [refreshState, setRefreshState] = useState(null);
  const sourceKey = `${documentId || ''}:${src || ''}`;
  const currentState = refreshState?.sourceKey === sourceKey ? refreshState : null;
  const currentSource = currentState ? currentState.currentSource : src;
  const hasRetried = currentState?.hasRetried || false;

  async function handleImageError() {
    if (!documentId || hasRetried) {
      setRefreshState({ sourceKey, currentSource: '', hasRetried: true });
      return;
    }

    setRefreshState({ sourceKey, currentSource, hasRetried: true });
    try {
      const result = await getDocumentAccess(documentId);
      setRefreshState({
        sourceKey,
        currentSource: result.document.fileUrl,
        hasRetried: true,
      });
    } catch (error) {
      console.error('Unable to refresh product photo:', error.message);
      setRefreshState({ sourceKey, currentSource: '', hasRetried: true });
    }
  }

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 ${className}`}
    >
      {currentSource ? (
        <img
          src={currentSource}
          alt={alt}
          loading="lazy"
          onError={handleImageError}
          className="size-full object-cover"
        />
      ) : (
        <Package aria-hidden="true" className="size-5" />
      )}
    </div>
  );
}

export default ProductImage;
