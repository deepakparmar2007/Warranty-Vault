import { PackagePlus } from 'lucide-react';
import { useParams } from 'react-router-dom';
import PagePlaceholder from './PagePlaceholder.jsx';

function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);

  return (
    <PagePlaceholder
      icon={PackagePlus}
      title={isEditing ? 'Edit product' : 'Add a product'}
      description="Record the product and purchase details shown on your documents."
      actionLabel="View products"
      actionTo="/products"
    />
  );
}

export default ProductFormPage;
