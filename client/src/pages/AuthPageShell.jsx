import { Link } from 'react-router-dom';
import Logo from '../components/common/Logo.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';

function AuthPageShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-light dark:bg-surface-dark">
      <header className="flex h-[4.5rem] items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6">
        <Logo />
        <ThemeToggle showLabel={false} />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        {children}
      </main>
      <footer className="px-4 pb-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-300">Return to WarrantyVault</Link>
      </footer>
    </div>
  );
}

export default AuthPageShell;
