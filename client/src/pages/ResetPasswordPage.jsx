import { KeyRound } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';
import AuthPageShell from './AuthPageShell.jsx';

function ResetPasswordPage() {
  return (
    <AuthPageShell>
      <div className="w-full max-w-xl">
        <PagePlaceholder
          icon={KeyRound}
          title="Choose a new password"
          description="Password reset links will be handled when account authentication is connected."
          actionLabel="Back to log in"
          actionTo="/login"
        />
      </div>
    </AuthPageShell>
  );
}

export default ResetPasswordPage;
