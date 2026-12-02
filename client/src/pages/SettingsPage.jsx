import { Settings } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';

function SettingsPage() {
  return (
    <PagePlaceholder
      icon={Settings}
      title="Settings"
      description="Manage account preferences and notification settings when those features are connected."
    />
  );
}

export default SettingsPage;
