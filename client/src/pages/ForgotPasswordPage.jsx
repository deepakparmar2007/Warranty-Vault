import { KeyRound } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';
import AuthPageShell from './AuthPageShell.jsx';

function ForgotPasswordPage() {
  return (
    <AuthPageShell>
      <div className="w-full max-w-xl">
        <PagePlaceholder
          icon={KeyRound}
          title="Reset your password"
          description="Password recovery will be available when account authentication is connected."
          actionLabel="Back to log in"
          actionTo="/login"
        />
      </div>
    </AuthPageShell>
  );
}

export default ForgotPasswordPage;
