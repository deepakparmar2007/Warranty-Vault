import { LayoutDashboard } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';

function DashboardPage() {
  return (
    <PagePlaceholder
      icon={LayoutDashboard}
      title="Dashboard"
      description="Your product overview, upcoming warranty dates, and saved records will appear here."
      actionLabel="Add a product"
      actionTo="/products/new"
    />
  );
}

export default DashboardPage;
