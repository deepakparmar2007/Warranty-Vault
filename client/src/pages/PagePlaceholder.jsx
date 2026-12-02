import { ArrowRight, Construction } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, CardContent } from '../components/ui/index.js';

function PagePlaceholder({
  actionLabel,
  actionTo,
  description,
  icon: Icon = Construction,
  title,
}) {
  return (
    <section className="mx-auto max-w-4xl">
      <div className="mb-7">
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Warranty Vault</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-brand-navy dark:text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
          <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300">
            <Icon aria-hidden="true" className="size-7" />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">This workspace is ready for your records</h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500 dark:text-slate-400">
            This page is a preview shell. Product data and account actions will be connected in a future milestone.
          </p>
          {actionLabel && actionTo && (
            <Link to={actionTo} className="mt-6">
              <Button rightIcon={<ArrowRight aria-hidden="true" className="size-4" />}>{actionLabel}</Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export default PagePlaceholder;
