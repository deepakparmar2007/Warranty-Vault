import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../services/api.js';
import { Button, Input } from '../components/ui/index.js';
import AuthPageShell from './AuthPageShell.jsx';

function ForgotPasswordPage() {
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  async function onSubmit({ email }) {
    setFormError('');
    setSuccessMessage('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSuccessMessage(data.message);
    } catch (error) {
      setFormError(error.response?.data?.message || 'We could not process that request. Please try again.');
    }
  }

  return (
    <AuthPageShell>
      <div>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Account recovery</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy dark:text-white">Forgot your password?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Enter your email address and, if an account exists, we’ll send a time-limited reset link.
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

          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </p>
          )}
          {successMessage && (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300">
              {successMessage}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            Send Reset Link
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

export default ForgotPasswordPage;
