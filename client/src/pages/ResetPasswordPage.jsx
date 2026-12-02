import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import PasswordStrength from '../components/auth/PasswordStrength.jsx';
import { Button, Input } from '../components/ui/index.js';
import { useAuth } from '../context/useAuth.js';
import api from '../services/api.js';
import AuthPageShell from './AuthPageShell.jsx';

function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { establishSession } = useAuth();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm();
  const password = useWatch({ control, name: 'password', defaultValue: '' });

  async function onSubmit(values) {
    setFormError('');
    try {
      const { data } = await api.post(`/auth/reset-password/${encodeURIComponent(token)}`, {
        password: values.password,
      });
      establishSession(data);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(error.response?.data?.message || 'We could not reset your password. The link may have expired.');
    }
  }

  return (
    <AuthPageShell>
      <div>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Account recovery</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy dark:text-white">Choose a new password</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Choose a strong password to secure your Warranty Vault account.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div>
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a new password"
              leftIcon={<LockKeyhole aria-hidden="true" className="size-4" />}
              error={errors.password?.message}
              {...register('password', {
                required: 'Password is required.',
                minLength: { value: 8, message: 'Use at least 8 characters.' },
                validate: (value) =>
                  (/[A-Za-z]/.test(value) && /\d/.test(value)) || 'Include at least one letter and one number.',
              })}
            />
            <PasswordStrength password={password} />
          </div>
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter your new password again"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Please confirm your password.',
              validate: (value) => value === password || 'Passwords do not match.',
            })}
          />

          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            Save New Password
          </Button>
        </form>

        <Link to="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to log in
        </Link>
      </div>
    </AuthPageShell>
  );
}

export default ResetPasswordPage;
