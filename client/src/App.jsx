import { useEffect, useState } from 'react';
import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL;

function App() {
  const [connection, setConnection] = useState({
    status: 'checking',
    service: 'Warranty Vault API',
    timestamp: null,
    message: 'Checking backend connection...',
  });

  useEffect(() => {
    if (!apiUrl) {
      setConnection((current) => ({
        ...current,
        status: 'error',
        message: 'VITE_API_URL is not configured.',
      }));
      return undefined;
    }

    const controller = new AbortController();

    axios
      .get(`${apiUrl}/health`, { signal: controller.signal })
      .then(({ data }) => {
        setConnection({
          status: data.status,
          service: data.service,
          timestamp: data.timestamp,
          message: data.status === 'ok' ? 'Backend API is reachable.' : 'Backend returned an unexpected status.',
        });
      })
      .catch((error) => {
        if (axios.isCancel(error)) {
          return;
        }

        setConnection({
          status: 'error',
          service: 'Warranty Vault API',
          timestamp: null,
          message: error.response?.data?.message || error.message,
        });
      });

    return () => controller.abort();
  }, []);

  const isConnected = connection.status === 'ok';
  const statusStyles = isConnected
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
    : connection.status === 'checking'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
          Warranty Vault
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Warranty Vault — System Initialized
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          Your product and warranty management workspace is ready.
        </p>

        <div className="mt-8 rounded-xl border border-slate-200 p-5 dark:border-slate-700" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">{connection.service}</h2>
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${statusStyles}`}>
              {connection.status === 'checking'
                ? 'Checking'
                : isConnected
                  ? 'Connected'
                  : 'Connection error'}
            </span>
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{connection.message}</p>
          {connection.timestamp && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">
              Last checked: {new Date(connection.timestamp).toLocaleString()}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
