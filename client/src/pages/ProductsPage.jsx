import { PackageSearch } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';

function ProductsPage() {
  return (
    <PagePlaceholder
      icon={PackageSearch}
      title="Products"
      description="Browse and search products you have added to your personal vault."
      actionLabel="Add a product"
      actionTo="/products/new"
    />
  );
}

export default ProductsPage;
