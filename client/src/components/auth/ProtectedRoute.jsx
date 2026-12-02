import { LoaderCircle } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

function ProtectedRoute() {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface-light dark:bg-surface-dark">
        <div role="status" className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-indigo-600" />
          Restoring your secure session...
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
