import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '../components/ui/index.js';
import { useAuth } from '../context/useAuth.js';
import AuthPageShell from './AuthPageShell.jsx';

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  async function onSubmit(credentials) {
    setFormError('');
    try {
      await login(credentials);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (error) {
      setFormError(error.response?.data?.message || 'We could not sign you in. Please try again.');
    }
  }

  return (
    <AuthPageShell>
      <div>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Welcome back</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy dark:text-white">Log in to your vault</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Enter your account details to continue.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            leftIcon={<Mail aria-hidden="true" className="size-4" />}
            error={errors.email?.message}
            {...register('email', {
              required: 'Email is required.',
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address.' },
            })}
          />
          <div>
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              leftIcon={<LockKeyhole aria-hidden="true" className="size-4" />}
              error={errors.password?.message}
              {...register('password', { required: 'Password is required.' })}
            />
            <div className="mt-2 flex justify-end">
              <Link to="/forgot-password" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                Forgot password?
              </Link>
            </div>
          </div>

          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting} rightIcon={<ArrowRight aria-hidden="true" className="size-4" />}>
            Log In
          </Button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-600 dark:text-slate-400">
          New to WarrantyVault?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
            Create a free account
          </Link>
        </p>
      </div>
    </AuthPageShell>
  );
}

export default LoginPage;
