export function ImigongoSpiral({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M32 32 m-4 0 a 4 4 0 1 0 8 0 a 8 8 0 1 0 -16 0 a 14 14 0 1 0 28 0 a 20 20 0 1 0 -40 0 a 26 26 0 1 0 52 0"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ImigongoDiamond({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M32 6 L58 32 L32 58 L6 32 Z" stroke="currentColor" strokeWidth="2.8" />
      <path d="M32 16 L48 32 L32 48 L16 32 Z" stroke="currentColor" strokeWidth="2.6" />
      <path d="M32 25 L39 32 L32 39 L25 32 Z" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

export function ImigongoChevron({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {[14, 28, 42].map((x) => (
        <path
          key={x}
          d={`M${x} 8 L${x + 10} 20 L${x} 32 L${x + 10} 44 L${x} 56`}
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

export function ImigongoPatternBar() {
  return (
    <div
      className="h-2.5 w-full opacity-55"
      style={{
        backgroundImage:
          'repeating-linear-gradient(135deg, #E9B94B 0px, #E9B94B 8px, #071426 8px, #071426 16px, #1457A6 16px, #1457A6 24px, #071426 24px, #071426 32px)',
      }}
    />
  );
}
