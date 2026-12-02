import { Package } from 'lucide-react';
import { useParams } from 'react-router-dom';
import PagePlaceholder from './PagePlaceholder.jsx';

function ProductDetailPage() {
  const { id } = useParams();

  return (
    <PagePlaceholder
      icon={Package}
      title="Product details"
      description={`Product record ${id} and its uploaded documents will appear here.`}
      actionLabel="Back to products"
      actionTo="/products"
    />
  );
}

export default ProductDetailPage;
