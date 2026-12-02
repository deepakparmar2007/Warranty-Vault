import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import PagePlaceholder from './PagePlaceholder.jsx';
import AuthPageShell from './AuthPageShell.jsx';

function LoginPage() {
  return (
    <AuthPageShell>
      <div className="w-full max-w-xl">
        <PagePlaceholder
          icon={LogIn}
          title="Log in to your vault"
          description="Your sign-in experience will be connected in a future milestone."
          actionLabel="Create an account"
          actionTo="/register"
        />
        <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
          Need help accessing your account?{' '}
          <Link to="/forgot-password" className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
            Reset your password
          </Link>
        </p>
      </div>
    </AuthPageShell>
  );
}

export default LoginPage;
