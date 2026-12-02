import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

function Logo({ className = '', to = '/' }) {
  return (
    <Link
      to={to}
      aria-label="WarrantyVault home"
      className={`inline-flex w-fit items-center gap-2.5 rounded-lg ${className}`}
    >
      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-navy text-white shadow-sm">
        <ShieldCheck aria-hidden="true" className="size-6" strokeWidth={2.2} />
      </span>
      <span className="text-lg font-extrabold tracking-tight text-brand-navy dark:text-white">
        Warranty<span className="text-indigo-600 dark:text-indigo-400">Vault</span>
      </span>
    </Link>
  );
}

export default Logo;
