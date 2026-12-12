import { Metadata } from 'next';
import Footer from '@/components/Footer';
import SelfAudit from '@/components/SelfAudit';
import { pageMetadata } from '@/lib/seo/metadata';

// "Where Your Week Goes" self-audit (fenlon11/pmOS#3423). Scored in the browser; no answer leaves
// the page, and the score only if the visitor sends it with a /consulting inquiry (pmOS#3656). lib/self-audit.test.ts checks the rendered text.
export const metadata: Metadata = pageMetadata('/self-audit', {
  title: 'Where Your Week Goes — Persistent Momentum',
  description:
    'Twenty questions on the routine work your team does by hand. Get a score and the three jobs to automate first.',
});

export default function SelfAuditPage() {
  return (
    <main>
      <section className="px-6 pt-16 pb-10 md:pt-24 md:pb-12" style={{ background: 'var(--color-bg)' }} data-print="hide">
        <div className="max-w-3xl mx-auto">
          <p
            className="text-xs font-semibold uppercase tracking-widest mb-4"
            style={{ color: 'var(--color-primary)', letterSpacing: '0.12em' }}
          >
            Self-audit
          </p>
          <h1
            className="text-4xl md:text-5xl font-bold mb-5 leading-[1.1]"
            style={{ color: 'var(--color-text-dark)', letterSpacing: '-0.02em' }}
          >
            Where Your Week Goes
          </h1>
          <p className="text-lg leading-relaxed" style={{ color: 'var(--color-text-dark-muted)' }}>
            Twenty routine jobs that small businesses often do by hand. For each one, pick how often someone on your
            team does it by hand. Your answers stay in this browser. Your score and the three jobs it names go with an inquiry only if you send one, and you can remove them first.
          </p>
        </div>
      </section>

      <section className="px-6 pb-16 md:pb-24" style={{ background: 'var(--color-bg)' }}>
        <div className="max-w-3xl mx-auto">
          <SelfAudit />
        </div>
      </section>

      <Footer />
    </main>
  );
}
