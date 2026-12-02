import { UserPlus } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';
import AuthPageShell from './AuthPageShell.jsx';

function RegisterPage() {
  return (
    <AuthPageShell>
      <div className="w-full max-w-xl">
        <PagePlaceholder
          icon={UserPlus}
          title="Create your free vault"
          description="Account registration and onboarding will be connected in a future milestone."
          actionLabel="Back to log in"
          actionTo="/login"
        />
      </div>
    </AuthPageShell>
  );
}

export default RegisterPage;
