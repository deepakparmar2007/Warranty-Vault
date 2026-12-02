import { FileCheck2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
import PagePlaceholder from './PagePlaceholder.jsx';

function ClaimViewPage() {
  const { id } = useParams();

  return (
    <PagePlaceholder
      icon={FileCheck2}
      title="Claim-ready packet"
      description={`A reviewable packet for product ${id} will be assembled from the details and files you provide. It will not be submitted automatically.`}
      actionLabel="Back to products"
      actionTo="/products"
    />
  );
}

export default ClaimViewPage;
