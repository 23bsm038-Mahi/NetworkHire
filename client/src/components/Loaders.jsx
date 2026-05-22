export function Skeleton({ className = "h-24" }) {
  return <div data-testid="skeleton" className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-white/10 ${className}`} />;
}
