import { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata('/privacy', {
  title: 'Privacy Policy — Persistent Momentum',
  description:
    'Privacy policy for Persistent Momentum and persistentmomentum.com.',
});

export default function PrivacyPolicy() {
  const lastUpdated = '2026-12-24';

  return (
    <main>
      {/* Header */}
      <section className="px-6 pt-20 pb-12" style={{ background: 'var(--color-bg)' }}>
        <div className="max-w-3xl mx-auto">
          <p
            className="text-xs font-semibold uppercase tracking-widest mb-4"
            style={{ color: 'var(--color-primary)', letterSpacing: '0.12em' }}
          >
            Legal
          </p>
          <h1
            className="text-4xl md:text-5xl font-bold mb-5 leading-[1.1]"
            style={{
              color: 'var(--color-text-dark)',
              letterSpacing: '-0.02em',
            }}
          >
            Privacy Policy
          </h1>
          <p
            className="text-sm"
            style={{ color: 'var(--color-text-dark-muted)' }}
          >
            Last updated &middot; {lastUpdated}
          </p>
        </div>
      </section>

      {/* Body */}
      <section
        className="px-6 pb-24 pt-4"
        style={{ background: 'var(--color-bg-light)' }}
      >
        <div className="max-w-3xl mx-auto">
          <div
            className="p-7 sm:p-10"
            style={{
              background: 'var(--color-bg-light-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <Intro>
              <p>
                Persistent Momentum, LLC (&ldquo;Persistent Momentum,&rdquo;
                &ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) is
                committed to protecting your privacy. This Privacy Policy
                explains how we collect, use, disclose, and safeguard your
                information when you visit our website, read our emails and
                newsletters, use our products, or otherwise interact with us.
              </p>
              <p>
                By accessing or using our services, you acknowledge that you
                have read, understood, and agree to be bound by this Privacy
                Policy.
              </p>
            </Intro>

            <Section num="01" title="Information we collect">
              <SubHeading>1.1 Personal information</SubHeading>
              <p>We collect information you provide directly, including:</p>
              <ul>
                <li>Name and contact information (email, phone, address)</li>
                <li>Company name and business information</li>
                <li>Communication preferences</li>
                <li>Anything else you provide through forms or messages</li>
              </ul>

              <SubHeading>1.2 Automatically collected</SubHeading>
              <p>When you access the site we may automatically collect:</p>
              <ul>
                <li>Device information (IP address, browser, OS)</li>
                <li>Usage data (pages viewed, links clicked, time on page)</li>
                <li>Approximate location from IP address</li>
                <li>Cookies and similar tracking technologies</li>
              </ul>

              <SubHeading>1.3 Third-party information</SubHeading>
              <p>
                If you connect a third-party account or interact with us
                through social platforms, we may receive your public profile
                information and email address from those platforms.
              </p>
            </Section>

            <Section num="02" title="How we use your information">
              <p>We use what we collect for these purposes:</p>
              <ul>
                <li>To provide, maintain, and improve our services</li>
                <li>To respond to your inquiries</li>
                <li>To send marketing emails, where you have opted in</li>
                <li>To personalize your experience</li>
                <li>To analyze usage and optimize the site</li>
                <li>To detect and prevent abuse</li>
                <li>To comply with legal obligations</li>
              </ul>
            </Section>

            <Section num="03" title="How we share your information">
              <SubHeading>3.1 Within Persistent Momentum and our affiliates</SubHeading>
              <p>
                Persistent Momentum, LLC operates several products and brands,
                and may own or control other businesses in the future. In this
                policy, &ldquo;affiliates&rdquo; means any company that
                Persistent Momentum, LLC owns or controls, or that is under
                common ownership or control with it.
              </p>
              <p>
                Information you provide to Persistent Momentum, or to any of
                its products or brands, may be shared with and used by
                Persistent Momentum and its affiliates for the purposes
                described in Section 2, including to tell you about their
                products where the law allows. Affiliates that receive your
                information must protect it in line with this Privacy Policy.
              </p>
              <ul>
                <li>
                  <strong>SMS data is excluded</strong> &middot; we never
                  share your mobile number or SMS opt-in with affiliates for
                  their marketing (see Section 12)
                </li>
                <li>
                  <strong>Consent where required</strong> &middot; where the
                  law requires your consent before an affiliate contacts you
                  for marketing (for example, in the EU, the UK, or Canada), we
                  ask for it first, and every marketing email includes a way to
                  unsubscribe
                </li>
                <li>
                  <strong>Your choice</strong> &middot; you can ask us at any
                  time to stop sharing your information with our affiliates for
                  their marketing (see Section 4)
                </li>
              </ul>
              <p>
                This section applies to information we collect on or after
                October 10, 2026. We will not share information collected
                before that date with our affiliates for their marketing
                unless you agree.
              </p>

              <SubHeading>3.2 Service providers</SubHeading>
              <p>
                We may share information with third-party providers performing
                services on our behalf, including:
              </p>
              <ul>
                <li>Email and communication services</li>
                <li>Analytics and site optimization</li>
                <li>CRM systems</li>
                <li>Payment processing</li>
              </ul>
              <p>
                Newsletter sign-ups are stored in Persistent Workforce, our own
                email product, and in HubSpot.
              </p>

              <SubHeading>3.3 Business transfers</SubHeading>
              <p>
                If we are involved in a merger, acquisition, financing,
                reorganization, bankruptcy, or sale of assets, your information
                may transfer as part of that transaction.
              </p>

              <SubHeading>3.4 Legal requirements</SubHeading>
              <p>
                We may disclose your information if required by law or in
                response to valid government requests.
              </p>

              <SubHeading>3.5 With your consent</SubHeading>
              <p>
                We may share information with third parties when you give us
                explicit consent.
              </p>
            </Section>

            <Section num="04" title="Your rights and choices">
              <p>You have certain rights regarding your personal information:</p>
              <ul>
                <li>
                  <strong>Access</strong> &middot; request the personal
                  information we hold about you
                </li>
                <li>
                  <strong>Correction</strong> &middot; ask us to correct
                  inaccurate information
                </li>
                <li>
                  <strong>Deletion</strong> &middot; request that we delete
                  your personal information
                </li>
                <li>
                  <strong>Opt out</strong> &middot; unsubscribe from marketing
                  emails any time
                </li>
                <li>
                  <strong>Portability</strong> &middot; receive your data in a
                  structured format
                </li>
                <li>
                  <strong>Restriction</strong> &middot; ask us to restrict
                  processing
                </li>
                <li>
                  <strong>Affiliate sharing</strong> &middot; ask us to stop
                  sharing your information with our affiliates for their
                  marketing
                </li>
              </ul>
              <p>
                To exercise any of these rights, email{' '}
                <a
                  href="mailto:info@persistentmomentum.com"
                  className="underline-offset-4 hover:underline"
                  style={{ color: 'var(--color-primary)' }}
                >
                  info@persistentmomentum.com
                </a>
                .
              </p>
            </Section>

            <Section num="05" title="Cookies and tracking">
              <p>
                We use cookies and similar tracking technologies. You can
                instruct your browser to refuse cookies or warn you when one is
                sent. Some portions of the site may not work without cookies.
                We count page views on our own servers, with no cookies: the
                count stores only the page, the day and whether the visit
                started on that page, never your IP address or device. Your
                browser keeps the first page you opened, and any campaign tags
                on the link you followed (for example, which post it was in),
                until you close the tab. They are saved with your sign-up if you
                subscribe to the newsletter.
              </p>
            </Section>

            <Section num="06" title="Data security">
              <p>
                We implement reasonable technical and organizational security
                measures to protect your information. No method of transmission
                over the internet is 100% secure, and we cannot guarantee
                absolute security.
              </p>
            </Section>

            <Section num="07" title="Data retention">
              <p>
                We retain personal information for as long as necessary to
                fulfill the purposes outlined in this Privacy Policy, unless a
                longer retention period is required or permitted by law.
              </p>
            </Section>

            <Section num="08" title="Children's privacy">
              <p>
                Our services are not directed to individuals under 18. We do
                not knowingly collect personal information from children. If
                you believe a child has provided us information, contact us and
                we will delete it.
              </p>
            </Section>

            <Section num="09" title="Third-party websites">
              <p>
                Our site may link to third-party websites that we do not
                operate. We assume no responsibility for their content or
                privacy practices. Review their privacy policies before
                providing information.
              </p>
            </Section>

            <Section num="10" title="International data transfers">
              <p>
                Your information may be transferred to and maintained on
                computers in jurisdictions whose data protection laws may
                differ from yours. By providing information, you consent to
                that transfer.
              </p>
            </Section>

            <Section num="11" title="Changes to this policy">
              <p>
                We may update this Privacy Policy from time to time. We will
                post the new version on this page and update the &ldquo;Last
                updated&rdquo; date. If we make a material change to how we use
                or share information we already hold, we will tell you before
                the change applies to that information and, where the law
                requires, ask for your consent.
              </p>
            </Section>

            <Section num="12" title="SMS and messaging consent">
              <p>
                If you provide your mobile number and opt in — through a form,
                a checkbox, or by texting us first — you consent to receive SMS
                and other text messages from Persistent Momentum, LLC related to
                the purpose you opted in for (for example, account notifications,
                customer support, or updates you requested). Consent to receive
                messages is not a condition of any purchase.
              </p>
              <ul>
                <li>
                  <strong>Message frequency</strong> &middot; varies based on
                  your activity and the messages you opt in to
                </li>
                <li>
                  <strong>Rates</strong> &middot; message and data rates may
                  apply, per your mobile carrier plan
                </li>
                <li>
                  <strong>Opt out</strong> &middot; reply <strong>STOP</strong>{' '}
                  at any time to cancel; reply <strong>HELP</strong> for help
                </li>
              </ul>
              <p>
                <strong>
                  We do not share your mobile opt-in information or consent with
                  any third parties or affiliates for their marketing or
                  promotional purposes.
                </strong>{' '}
                Mobile information collected through SMS consent is used only to
                deliver the messages you opted in to receive and is never sold,
                rented, or shared for marketing. Where we use service providers
                to send messages on our behalf, they process the data only to
                deliver those messages and are contractually barred from using
                it for any other purpose.
              </p>
            </Section>

            <Section num="13" title="Contact us" last>
              <p>
                Questions about this Privacy Policy? Reach out via{' '}
                <Link
                  href="/contact"
                  className="underline-offset-4 hover:underline"
                  style={{ color: 'var(--color-primary)' }}
                >
                  the contact page
                </Link>{' '}
                or directly:
              </p>
              <div
                className="mt-4 p-5"
                style={{
                  background: 'var(--color-bg-light-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius)',
                }}
              >
                <p
                  className="font-bold"
                  style={{ color: 'var(--color-text-dark)' }}
                >
                  Persistent Momentum, LLC
                </p>
                <p
                  className="mt-2 text-sm"
                  style={{ color: 'var(--color-text-dark-muted)' }}
                >
                  Email:{' '}
                  <a
                    href="mailto:info@persistentmomentum.com"
                    className="underline-offset-4 hover:underline"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    info@persistentmomentum.com
                  </a>
                </p>
              </div>
            </Section>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

/* ───────────────────── Local helpers ───────────────────── */

function Intro({ children }: { children: React.ReactNode }) {
  return <div className="legal-prose space-y-4">{children}</div>;
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3
      className="mt-6 text-base font-bold"
      style={{ color: 'var(--color-text-dark)' }}
    >
      {children}
    </h3>
  );
}

function Section({
  num,
  title,
  children,
}: {
  num: string;
  title: string;
  last?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <header className="mb-5 flex items-baseline gap-4">
        <span
          className="text-xs font-semibold tracking-widest"
          style={{
            color: 'var(--color-primary)',
            letterSpacing: '0.12em',
          }}
        >
          {num}
        </span>
        <h2
          className="text-xl sm:text-2xl font-bold tracking-tight"
          style={{
            color: 'var(--color-text-dark)',
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h2>
      </header>
      <div className="legal-prose space-y-3">{children}</div>
    </section>
  );
}
