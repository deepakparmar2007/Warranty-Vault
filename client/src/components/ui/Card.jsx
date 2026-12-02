function Card({ children, className = '', ...props }) {
  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

function CardHeader({ children, className = '', ...props }) {
  return (
    <div className={`space-y-1.5 p-5 sm:p-6 ${className}`} {...props}>
      {children}
    </div>
  );
}

function CardTitle({ children, className = '', ...props }) {
  return (
    <h2 className={`text-lg font-semibold tracking-tight text-slate-900 dark:text-white ${className}`} {...props}>
      {children}
    </h2>
  );
}

function CardDescription({ children, className = '', ...props }) {
  return <p className={`text-sm text-slate-500 dark:text-slate-400 ${className}`} {...props}>{children}</p>;
}

function CardContent({ children, className = '', ...props }) {
  return <div className={`p-5 pt-0 sm:p-6 sm:pt-0 ${className}`} {...props}>{children}</div>;
}

export { CardHeader, CardTitle, CardDescription, CardContent };
export default Card;
