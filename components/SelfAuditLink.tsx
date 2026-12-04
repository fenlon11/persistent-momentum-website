import Link from 'next/link';

// The one link from articles and /newsletter to the "Where Your Week Goes" self-audit
// (fenlon11/pmOS#3497). A link only: no capture, no price.
export default function SelfAuditLink() {
  return (
    <aside
      aria-labelledby="self-audit-link"
      className="mt-12 p-6"
      style={{
        background: 'var(--color-bg-light-secondary)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius)',
      }}
    >
      <h2 id="self-audit-link" className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-dark)', letterSpacing: '-0.02em' }}>
        Where Your Week Goes
      </h2>
      <p className="text-base mb-4" style={{ color: 'var(--color-text-dark-muted)' }}>
        20 questions, scored on the page. See which three jobs to automate first.
      </p>
      <Link href="/self-audit" className="font-semibold underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
        Take the self-audit
      </Link>
    </aside>
  );
}
