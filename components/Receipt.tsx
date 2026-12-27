import type { Receipt as ReceiptData } from '@/content/issues';
import { formatDate } from '@/components/content/format';

// The receipt: the brand device, matching the social cards. White paper on Deep Navy, torn edges, tabular
// figures, a rubber-stamped verdict. Real HTML text in reading order (title, line items, human checks, what
// broke, verdict, source), no image. The leaders and torn edges are decoration only.
const rule = '1px dashed rgb(2 10 46 / 0.4)';
const paper = 'var(--color-bg)';
const ink = 'var(--color-text-dark)';
const label = { letterSpacing: '0.14em', color: ink } as const;

function Edge({ side }: { side: 'top' | 'bottom' }) {
  const [a, b] = side === 'top' ? ['45deg', '315deg'] : ['135deg', '225deg'];
  return (
    <div
      aria-hidden
      style={{
        height: '8px',
        background: `linear-gradient(${a}, ${paper} 4px, transparent 0) 0 0 / 8px 8px, linear-gradient(${b}, ${paper} 4px, transparent 0) 0 0 / 8px 8px`,
      }}
    />
  );
}

export default function Receipt({ receipt, compact = false }: { receipt: ReceiptData; compact?: boolean }) {
  const body = compact ? 'text-sm' : 'text-base';
  const big = compact ? 'text-xl' : 'text-2xl';
  return (
    <figure
      aria-label={`The receipt: ${receipt.title}`}
      className="relative m-0 w-full max-w-md"
      style={{ filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.35))' }}
    >
      <Edge side="top" />
      <div
        className={compact ? 'px-5 py-5' : 'px-6 py-7'}
        style={{ background: paper, color: ink, fontVariantNumeric: 'tabular-nums' }}
      >
        <div className="flex items-baseline justify-between gap-3 text-xs font-extrabold uppercase" style={label}>
          <p className="m-0">The receipt</p>
          <p className="m-0">
            <time dateTime={receipt.date}>{formatDate(receipt.date)}</time>
          </p>
        </div>
        <p className={`m-0 mt-3 font-extrabold leading-tight ${big}`} style={{ letterSpacing: '-0.02em' }}>
          {receipt.title}
        </p>
        <p className={`m-0 mt-1 ${body}`}>{receipt.for}</p>

        <dl className="m-0 mt-4 py-3" style={{ borderTop: rule, borderBottom: rule }}>
          {receipt.lines.map((l) => (
            <div key={l.label} className={`flex items-baseline gap-2 py-1 ${body}`}>
              <dt>{l.label}</dt>
              <span aria-hidden className="min-w-4 flex-1" style={{ borderBottom: '2px dotted rgb(2 10 46 / 0.3)' }} />
              <dd className="m-0 shrink-0 whitespace-nowrap font-extrabold">{l.value}</dd>
            </div>
          ))}
        </dl>

        <div className={`mt-3 ${body}`}>
          <p className="m-0 text-xs font-extrabold uppercase" style={label}>
            Human checks
          </p>
          <p className="m-0 mt-0.5 leading-snug">{receipt.humanChecks}</p>
          <p className="m-0 mt-3 text-xs font-extrabold uppercase" style={label}>
            What broke
          </p>
          <p className="m-0 mt-0.5 leading-snug">{receipt.broke}</p>
        </div>

        {/* The stamp drops under the verdict when a phone is too narrow for both ("HAND IT OFF" is the longest). */}
        <div className="mt-4 pt-3 flex flex-wrap items-center gap-3" style={{ borderTop: rule }}>
          <div className={`min-w-32 flex-1 ${body}`}>
            <p className="m-0 text-xs font-extrabold uppercase" style={label}>
              Verdict
            </p>
            <p className="m-0 mt-0.5 leading-snug">{receipt.verdict}</p>
          </div>
          <p
            className={`m-0 ml-auto px-3 py-1.5 font-black uppercase whitespace-nowrap text-center leading-none ${compact ? 'text-lg' : 'text-2xl'}`}
            style={{
              color: 'var(--color-primary)',
              border: '3px solid var(--color-primary)',
              borderRadius: '6px',
              letterSpacing: '0.04em',
              transform: 'rotate(-4deg)',
              opacity: 0.9,
            }}
          >
            {receipt.stamp}
          </p>
        </div>

        <p className={`m-0 mt-4 pt-3 text-center ${compact ? 'text-xs' : 'text-sm'}`} style={{ borderTop: rule }}>
          {receipt.source}
        </p>
      </div>
      <Edge side="bottom" />
    </figure>
  );
}
