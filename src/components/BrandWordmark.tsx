export function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`} aria-label="Here">
      here<span className="wordmark-dot" aria-hidden="true">.</span>
    </span>
  );
}
