import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  Check,
  Clock3,
  Cloud,
  FileCheck2,
  FileImage,
  FileText,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import Logo from '../components/common/Logo.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import { Button, StatusBadge } from '../components/ui/index.js';

const navigationLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Security', href: '#security' },
  { label: 'FAQ', href: '#faq' },
];

const CURRENT_YEAR = new Date().getFullYear();

const productExamples = [
  {
    name: 'MacBook Air 13″',
    detail: 'Apple · Purchased 18 Mar 2025',
    price: '₹1,14,900',
    status: 'Active',
    daysRemaining: 245,
    icon: FileText,
    iconStyle: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300',
  },
  {
    name: 'LG Split AC 1.5 Ton',
    detail: 'LG · Purchased 02 Jun 2024',
    price: '₹42,990',
    status: 'Expiring Soon',
    daysRemaining: 12,
    icon: Cloud,
    iconStyle: 'bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-300',
  },
  {
    name: 'Sony WH-1000XM5',
    detail: 'Sony · Purchased 21 Jan 2023',
    price: '₹29,990',
    status: 'Expired',
    icon: FileImage,
    iconStyle: 'bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300',
  },
];

const features = [
  {
    title: 'Faded Receipt Protection',
    description: 'Save a digital copy before thermal ink fades, alongside the product details you need later.',
    icon: FileImage,
    style: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  {
    title: 'Smart Expiry Engine',
    description: 'Calculate coverage dates from the purchase and warranty terms you enter.',
    icon: Clock3,
    style: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
  {
    title: '30/7/1-Day Reminders',
    description: 'Get timely nudges at 30, 7, and 1 day before a recorded warranty expiry.',
    icon: BellRing,
    style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  {
    title: 'Instant Claim Packets',
    description: 'Bring product details and your uploaded documents together in a downloadable packet.',
    icon: FileCheck2,
    style: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  {
    title: 'Private User Isolation',
    description: 'Keep your household product records organized in your own personal vault.',
    icon: ShieldCheck,
    style: 'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  {
    title: 'Multi-Device Cloud Access',
    description: 'Reach your saved product records and documents from the devices you use.',
    icon: Cloud,
    style: 'bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300',
  },
];

const steps = [
  {
    number: '01',
    title: 'Add product & purchase info',
    description: 'Record the product name, purchase date, price, and the details from your paperwork.',
    icon: Plus,
  },
  {
    number: '02',
    title: 'Upload receipt & warranty card',
    description: 'Keep receipt scans, invoices, and warranty documents together with the item.',
    icon: Upload,
  },
  {
    number: '03',
    title: 'Track expiry & download a packet',
    description: 'Review upcoming dates and prepare a claim-ready packet from your saved records.',
    icon: FileCheck2,
  },
];

const faqs = [
  {
    question: 'How does Warranty Vault keep my data private?',
    answer:
      'Your vault is intended for your own product records and uploaded documents. Only add files you are comfortable storing in your account, and never share your password.',
  },
  {
    question: 'Which document file types can I upload?',
    answer:
      'The document flow is designed for PDF, JPG, and PNG files, such as receipts, invoices, warranty cards, and product photos.',
  },
  {
    question: 'When will I get warranty reminders?',
    answer:
      'Reminders are scheduled for 30, 7, and 1 day before the expiry date recorded in your vault. They are based on the dates you provide.',
  },
  {
    question: 'Does the app verify manufacturer warranty terms?',
    answer:
      'No. Warranty Vault organizes the purchase and warranty information you enter; it does not verify manufacturer policies or determine claim eligibility. Check your documents or contact the manufacturer for authoritative terms.',
  },
  {
    question: 'Will Warranty Vault submit a claim for me?',
    answer:
      'No. You can prepare and download a claim-ready packet containing your saved information and documents, then review and submit it to the manufacturer or service provider yourself.',
  },
];

function MockDashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-indigo-200/70 via-sky-100/40 to-emerald-100/60 blur-2xl dark:from-indigo-900/30 dark:via-slate-900/10 dark:to-emerald-900/20" />
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/30 sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-navy text-white">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">My warranty vault</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">A sample dashboard</p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            Sample records
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 p-4 sm:gap-3 sm:p-6">
          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/50 sm:p-4">
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Active</p>
            <p className="mt-1 text-xl font-bold text-emerald-900 dark:text-emerald-100">08</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/50 sm:p-4">
            <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">Expiring soon</p>
            <p className="mt-1 text-xl font-bold text-amber-950 dark:text-amber-100">02</p>
          </div>
          <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/50 sm:p-4">
            <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">Expired</p>
            <p className="mt-1 text-xl font-bold text-rose-950 dark:text-rose-100">01</p>
          </div>
        </div>

        <div className="px-4 pb-3 sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Recently added</p>
            <span className="text-xs text-slate-500 dark:text-slate-400">Sample purchase records</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {productExamples.map(({ detail, daysRemaining, icon: Icon, iconStyle, name, price, status }) => (
              <div key={name} className="flex items-center gap-3 py-3">
                <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{name}</p>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{price}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{detail}</p>
                </div>
                <div className="hidden shrink-0 sm:block">
                  <StatusBadge status={status} daysRemaining={daysRemaining} />
                </div>
                <div className="shrink-0 sm:hidden">
                  <StatusBadge status={status} className="whitespace-nowrap px-2 py-0.5 text-[10px]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400 sm:px-6">
          <Sparkles aria-hidden="true" className="size-3.5 text-indigo-500" />
          Dates and statuses shown are illustrative.
        </div>
      </div>
    </div>
  );
}

function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <div className="min-h-screen overflow-hidden bg-surface-light text-slate-900 dark:bg-surface-dark dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/90">
        <nav className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8" aria-label="Public navigation">
          <Logo />

          <div className="hidden items-center gap-7 lg:flex">
            {navigationLinks.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300"
              >
                {label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle showLabel={false} />
            <Link to="/login" className="hidden sm:block">
              <Button variant="ghost" size="sm">Log In</Button>
            </Link>
            <Link to="/register" className="hidden sm:block">
              <Button size="sm">Get Started Free</Button>
            </Link>
            <button
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              className="inline-flex size-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300 lg:hidden"
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
            </button>
          </div>
        </nav>

        {isMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 lg:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {navigationLinks.map(({ href, label }) => (
                <a
                  key={href}
                  href={href}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  {label}
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link to="/login" onClick={closeMenu}>
                  <Button variant="outline" className="w-full">Log In</Button>
                </Link>
                <Link to="/register" onClick={closeMenu}>
                  <Button className="w-full">Get Started Free</Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        <section className="relative isolate overflow-hidden">
          <div className="pointer-events-none absolute -right-36 -top-32 -z-10 size-[34rem] rounded-full bg-indigo-200/40 blur-3xl dark:bg-indigo-900/20" />
          <div className="pointer-events-none absolute -left-48 top-64 -z-10 size-[30rem] rounded-full bg-sky-100/70 blur-3xl dark:bg-sky-950/30" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:px-8 lg:py-24">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm dark:border-indigo-900 dark:bg-slate-900/80 dark:text-indigo-300">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950">
                  <Sparkles aria-hidden="true" className="size-3" />
                </span>
                A calmer way to manage what you own
              </div>
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-brand-navy dark:text-white sm:text-5xl lg:text-[3.55rem]">
                Never Lose a Receipt or Miss a Warranty Claim Again
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8">
                Keep digital copies before thermal receipts fade, track expiry dates from the warranty details you enter, and prepare claim-ready document packets in one place.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register">
                  <Button size="lg" className="w-full shadow-lg shadow-indigo-600/20 sm:w-auto" rightIcon={<ArrowRight aria-hidden="true" className="size-4" />}>
                    Start Your Free Vault
                  </Button>
                </Link>
                <a href="#features">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto" leftIcon={<ArrowDown aria-hidden="true" className="size-4" />}>
                    Explore Features
                  </Button>
                </a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-4 text-emerald-600" />Organize your records</span>
                <span className="inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-4 text-emerald-600" />Plan around recorded dates</span>
                <span className="inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-4 text-emerald-600" />Your claim, your decision</span>
              </div>
            </div>
            <MockDashboardPreview />
          </div>
        </section>

        <section id="features" className="scroll-mt-24 border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950/50 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-11 max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Everything in one place</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-brand-navy dark:text-white sm:text-4xl">
                Less searching. More peace of mind.
              </h2>
              <p className="mt-4 leading-7 text-slate-600 dark:text-slate-400">
                A practical home for the documents, dates, and details that help you make use of the coverage you purchased.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ description, icon: Icon, style, title }) => (
                <article key={title} className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-lg hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-indigo-900 dark:hover:bg-slate-900 dark:hover:shadow-black/20">
                  <span className={`mb-5 inline-flex size-11 items-center justify-center rounded-xl ${style}`}>
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="text-base font-bold text-brand-navy dark:text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Simple by design</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-brand-navy dark:text-white sm:text-4xl">
                From shoebox to searchable in three steps
              </h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {steps.map(({ description, icon: Icon, number, title }, index) => (
                <article key={number} className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
                  {index < steps.length - 1 && <div className="absolute right-0 top-12 hidden h-px w-6 translate-x-full bg-indigo-200 dark:bg-indigo-900 lg:block" />}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold tracking-widest text-indigo-600 dark:text-indigo-400">{number}</span>
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-slate-100 text-brand-navy dark:bg-slate-800 dark:text-slate-100">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-brand-navy dark:text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="security" className="scroll-mt-24 border-y border-slate-200 bg-brand-navy py-14 text-white dark:border-slate-800 sm:py-16">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-200">
                <ShieldCheck aria-hidden="true" className="size-4" />
                Your records, clearly organized
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">A personal vault for the details you choose to save.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                Keep your purchase records and uploaded documents together. Warranty Vault works from information you provide; it does not verify manufacturer policies or decide claim eligibility.
              </p>
            </div>
            <Link to="/register" className="shrink-0">
              <Button variant="secondary" size="lg" rightIcon={<ArrowRight aria-hidden="true" className="size-4" />}>
                Create your vault
              </Button>
            </Link>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 bg-white py-16 dark:bg-slate-950/50 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="mb-9 text-center">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Good to know</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-brand-navy dark:text-white">Frequently asked questions</h2>
            </div>
            <div className="space-y-3">
              {faqs.map(({ answer, question }) => (
                <details key={question} className="group rounded-xl border border-slate-200 bg-slate-50/60 p-5 open:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:open:bg-slate-900">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 marker:hidden dark:text-white">
                    {question}
                    <Plus aria-hidden="true" className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 pr-7 text-sm leading-6 text-slate-600 dark:text-slate-400">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-center lg:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
              A thoughtful home for product records, receipts, and warranty dates—so the important details are easier to find when you need them.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navigationLinks.map(({ href, label }) => (
              <a key={href} href={href} className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-300">
                {label}
              </a>
            ))}
            <Link to="/login" className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-300">Log In</Link>
          </div>
          <div className="border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 md:col-span-2">
            © {CURRENT_YEAR} WarrantyVault. Warranty dates and claim documents are based on information you provide.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
