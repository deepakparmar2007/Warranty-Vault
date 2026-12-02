import { Link } from 'react-router-dom';
import { CircleHelp, Home } from 'lucide-react';
import Logo from '../components/common/Logo.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import { Button } from '../components/ui/index.js';

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-light dark:bg-surface-dark">
      <header className="flex h-[4.5rem] items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6">
        <Logo />
        <ThemeToggle showLabel={false} />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="max-w-lg text-center">
          <span className="mx-auto inline-flex size-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
            <CircleHelp aria-hidden="true" className="size-8" />
          </span>
          <p className="mt-6 text-sm font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">404 · Page not found</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-brand-navy dark:text-white">This page isn’t in your vault.</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
            The link may be incorrect, or the page may have moved.
          </p>
          <Link to="/" className="mt-7 inline-flex">
            <Button leftIcon={<Home aria-hidden="true" className="size-4" />}>Go to home</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

export default NotFoundPage;
