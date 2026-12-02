const checks = [
  { label: '8+ characters', test: (value) => value.length >= 8 },
  { label: 'A letter', test: (value) => /[A-Za-z]/.test(value) },
  { label: 'A number', test: (value) => /\d/.test(value) },
];

function PasswordStrength({ password = '' }) {
  const score = checks.filter(({ test }) => test(password)).length;
  const strength = score === checks.length ? 'Strong' : score >= 2 ? 'Getting there' : 'Needs work';
  const activeColor =
    score === checks.length
      ? 'bg-emerald-500'
      : score >= 2
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <div className="mt-2" role="status" aria-live="polite" aria-label={`Password strength: ${strength}`}>
      <div className="flex gap-1.5" aria-hidden="true">
        {checks.map(({ label }, index) => (
          <span
            key={label}
            className={`h-1 flex-1 rounded-full ${index < score ? activeColor : 'bg-slate-200 dark:bg-slate-700'}`}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Use at least 8 characters, including a letter and a number.
        </p>
        {password && (
          <span className={`shrink-0 text-xs font-semibold ${score === 3 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {strength}
          </span>
        )}
      </div>
    </div>
  );
}

export default PasswordStrength;
