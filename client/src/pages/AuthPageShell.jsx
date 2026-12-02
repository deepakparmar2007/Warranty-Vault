import { BellRing, FileText, ShieldCheck } from 'lucide-react';
import Logo from '../components/common/Logo.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';

const benefits = [
  { icon: FileText, text: 'Keep receipts and product records together.' },
  { icon: BellRing, text: 'Plan around the warranty dates you provide.' },
  { icon: ShieldCheck, text: 'Prepare claim documents for your own review.' },
];

function AuthPageShell({ children }) {
  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden min-h-screen flex-col overflow-hidden bg-brand-navy px-10 py-10 text-white dark:bg-slate-950 lg:flex xl:px-16">
        <div className="pointer-events-none absolute -right-36 -top-20 size-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-36 size-[30rem] rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative z-10">
          <Logo inverse />
        </div>
        <div className="relative z-10 my-auto max-w-xl py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-indigo-200">
            <ShieldCheck aria-hidden="true" className="size-4" />
            A more organized home for what you own
          </span>
          <h1 className="mt-7 text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Your products, receipts, and warranty dates—together.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
            Keep the details you enter close at hand and prepare documents for a claim when you need them.
          </p>
          <ul className="mt-9 space-y-4">
            {benefits.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-white/10 text-indigo-200">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 text-xs leading-5 text-slate-400">
          Warranty dates are based on the information and documents you provide.
        </p>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex h-[4.5rem] items-center justify-between px-4 sm:px-8 lg:justify-end lg:px-10">
          <div className="lg:hidden">
            <Logo />
          </div>
          <ThemeToggle showLabel={false} />
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="px-4 pb-6 text-center text-xs text-slate-500 dark:text-slate-400">
          <p>Warranty Vault helps organize the records and documents you choose to provide.</p>
        </footer>
      </div>
    </div>
  );
}

export default AuthPageShell;
