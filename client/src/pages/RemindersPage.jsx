import { BellRing } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';

function RemindersPage() {
  return (
    <PagePlaceholder
      icon={BellRing}
      title="Reminders"
      description="Review upcoming reminder dates calculated from warranty information you provide."
    />
  );
}

export default RemindersPage;
