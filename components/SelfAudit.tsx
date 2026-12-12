'use client';

import { useState } from 'react';
import { ANSWERS, AUDIT_STORAGE_KEY, QUESTIONS, printSummary, scoreAudit, toStoredAudit } from '@/lib/self-audit';

// "Where Your Week Goes" (fenlon11/pmOS#3423). Answers live in component state only: no <form>,
// no request. The CTA is a plain <a> so nothing prefetches when it scrolls into view; on click it
// hands the finished score to /consulting through sessionStorage (fenlon11/pmOS#3656), where the
// visitor sees it and can remove it before submitting. "Print or save as PDF" uses the browser's
// print dialog; the @media print rule in app/globals.css keeps only the result (fenlon11/pmOS#3801).
const headingStyle = { color: 'var(--color-text-dark)', letterSpacing: '-0.02em' };
const mutedStyle = { color: 'var(--color-text-dark-muted)' };
const cardStyle = {
  background: 'var(--color-bg-light-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
};

export default function SelfAudit() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answered = QUESTIONS.filter((q) => answers[q.id] !== undefined).length;
  const result = answered === QUESTIONS.length ? scoreAudit(answers) : null;
  const printLines = result ? printSummary(result, new Date().toLocaleDateString()) : null;

  // A changed answer makes any score carried earlier stale; the CTA writes the new one.
  const clearCarried = () => {
    try {
      sessionStorage.removeItem(AUDIT_STORAGE_KEY);
    } catch {
      // Storage blocked: nothing was stored.
    }
  };

  const carryScore = () => {
    try {
      if (result) sessionStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(toStoredAudit(result)));
      else sessionStorage.removeItem(AUDIT_STORAGE_KEY);
    } catch {
      // Storage blocked: the link still opens /consulting, just without the score.
    }
  };

  return (
    <div>
      <ol className="space-y-5" data-print="hide">
        {QUESTIONS.map((q, i) => (
          <li key={q.id} className="p-5 sm:p-6" style={cardStyle}>
            <fieldset>
              <legend className="mb-4 leading-relaxed" style={{ color: 'var(--color-text-dark)' }}>
                <span className="font-semibold" style={{ color: 'var(--color-primary)' }}>
                  {i + 1}.
                </span>{' '}
                {q.text}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {ANSWERS.map((a) => {
                  const checked = answers[q.id] === a.value;
                  return (
                    <label
                      key={a.value}
                      className="flex items-center gap-3 px-4 py-3 cursor-pointer text-sm"
                      style={{
                        border: `1px solid ${checked ? 'var(--color-primary)' : 'var(--color-border)'}`,
                        borderRadius: 'var(--radius)',
                        background: 'var(--color-bg)',
                        color: 'var(--color-text-dark)',
                      }}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={a.value}
                        checked={checked}
                        onChange={() => {
                          setAnswers((prev) => ({ ...prev, [q.id]: a.value }));
                          clearCarried();
                        }}
                      />
                      {a.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      <section aria-live="polite" className="mt-10 p-6 sm:p-8" style={cardStyle} data-print="result">
        {result ? (
          <>
            <p className="text-sm font-semibold mb-6" data-print="only">
              {printLines![0]}
            </p>
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--color-primary)' }}>
              Your score
            </p>
            <p className="text-4xl font-bold mb-4" style={headingStyle}>
              {result.total} <span className="text-lg font-medium" style={mutedStyle}>out of {result.max}</span>
            </p>
            <h2 className="text-2xl font-bold mb-2" style={headingStyle}>
              {result.band.title}
            </h2>
            <p className="mb-6 leading-relaxed" style={mutedStyle}>
              {result.band.text}
            </p>
            <h3 className="text-lg font-bold mb-3" style={headingStyle}>
              Your top three jobs to automate
            </h3>
            <ol className="mb-8 space-y-2 list-decimal pl-6" style={{ color: 'var(--color-text-dark)' }}>
              {result.topThree.map((q) => (
                <li key={q.id}>{q.job}</li>
              ))}
            </ol>
          </>
        ) : (
          <p className="mb-6" style={mutedStyle}>
            {answered} of {QUESTIONS.length} answered. Answer all {QUESTIONS.length} to see your score and your top
            three jobs to automate.
          </p>
        )}
        <div className="flex flex-wrap gap-3" data-print="hide">
          <a
            href="/consulting?from=self-audit"
            onClick={carryScore}
            className="inline-block px-6 py-3 font-semibold"
            style={{ background: 'var(--color-primary)', color: 'var(--color-glow-white)', borderRadius: 'var(--radius)' }}
          >
            Bring your score to a 20-minute intro call
          </a>
          {result && (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-3 font-semibold cursor-pointer"
              style={{
                background: 'transparent',
                color: 'var(--color-primary)',
                border: '1px solid var(--color-primary)',
                borderRadius: 'var(--radius)',
              }}
            >
              Print or save as PDF
            </button>
          )}
        </div>
        {printLines && (
          <p className="font-semibold" data-print="only">
            {printLines.at(-1)}
          </p>
        )}
      </section>
    </div>
  );
}
