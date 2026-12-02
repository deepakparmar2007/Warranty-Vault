import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, UserRound } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button, Input } from '../components/ui/index.js';
import PasswordStrength from '../components/auth/PasswordStrength.jsx';
import { useAuth } from '../context/useAuth.js';
import AuthPageShell from './AuthPageShell.jsx';

function RegisterPage() {
  const { register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm();
  const password = useWatch({ control, name: 'password', defaultValue: '' });

  async function onSubmit(values) {
    const details = { ...values };
    delete details.confirmPassword;
    setFormError('');
    try {
      await createAccount(details);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(error.response?.data?.message || 'We could not create your account. Please try again.');
    }
  }

  return (
    <AuthPageShell>
      <div>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Start with the essentials</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy dark:text-white">Create your free vault</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          One account for product details, receipts, and warranty dates.
        </p>

        <form className="mt-7 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            label="Full name"
            autoComplete="name"
            placeholder="Your name"
            leftIcon={<UserRound aria-hidden="true" className="size-4" />}
            error={errors.name?.message}
            {...register('name', {
              required: 'Your name is required.',
              maxLength: { value: 80, message: 'Name must be 80 characters or fewer.' },
            })}
          />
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
              autoComplete="new-password"
              placeholder="Create a password"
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
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter your password again"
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

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting} rightIcon={<ArrowRight aria-hidden="true" className="size-4" />}>
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
            Log in
          </Link>
        </p>
      </div>
    </AuthPageShell>
  );
}

export default RegisterPage;
