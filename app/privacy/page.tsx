import Link from "next/link";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What information PVC Voices collects, how it is used and shared, and the choices you have.",
};

const UPDATED = "December 19, 2026";
const SUPPORT = "support@pvcvoices.org";

export default function PrivacyPage() {
  return (
    <>
      <PageHero current="Privacy Policy" kicker="Legal" title="Privacy Policy">
        <p>Last updated {UPDATED}</p>
      </PageHero>

      <main>
        <div className="wrap-narrow legal" style={{ paddingTop: 52, paddingBottom: 76 }}>
          <p>
            PVC Voices (&ldquo;we,&rdquo; &ldquo;us&rdquo;) is a patient-run
            education and advocacy website at pvcvoices.org. This policy
            explains what information we collect, why, who we share it with,
            and the choices you have. We do not sell your personal
            information, and we never use it for marketing by anyone else.
          </p>

          <h2>Information you give us</h2>
          <ul>
            <li>
              <strong>Your account.</strong> When you sign up, we collect your
              first name, city, email address, and password. Passwords are
              handled by our login provider and are never visible to us.
            </li>
            <li>
              <strong>Stories and replies.</strong> What you write is published
              on the site for anyone to read, along with the display name and
              city you choose to show. Please don&apos;t include details you
              want to keep private.
            </li>
            <li>
              <strong>Advocacy emails.</strong> If you ask us to email the
              advocacy letter for you, we collect your full name, city,
              account email, any comments you add, and which organizations
              you chose. That information is placed in the letter, which we
              send to those organizations (currently the Heart Rhythm Society,
              the American College of Cardiology, and the American Heart
              Association), with you copied. We keep a record so you can see
              your history on your profile and so we can apply the
              once-per-month limit.
            </li>
            <li>
              <strong>Contact form and newsletter.</strong> If you send us a
              message or sign up for updates, we collect your name (if given),
              email address, and message.
            </li>
            <li>
              <strong>Reports.</strong> If you report a story or reply, we
              record what was reported and whether you were logged in.
            </li>
          </ul>

          <h2>Health information</h2>
          <p>
            Stories, replies, and letter comments may include information
            about your health. You choose what to share. Anything you post as
            a story or reply is public, so share only what you are
            comfortable with. PVC Voices is not a healthcare provider, and
            information you share with us is not protected health information
            under HIPAA.
          </p>

          <h2>Information collected automatically</h2>
          <p>
            Our hosting provider keeps standard server logs (such as IP
            address, browser type, and pages requested) for security and
            reliability. We use cookies only as described under{" "}
            <a href="#cookies">Cookies</a> below. We do not use advertising
            cookies or sell data to advertisers.
          </p>

          <h2>How we use information</h2>
          <ul>
            <li>To run your account and show your profile and history.</li>
            <li>To publish the stories and replies you choose to post.</li>
            <li>To send the advocacy emails you ask us to send, and to copy you on them.</li>
            <li>To respond to your messages and send updates you signed up for.</li>
            <li>To keep the site safe, prevent spam and abuse, and enforce our <Link href="/terms">Terms and Conditions</Link>.</li>
          </ul>

          <h2>Who we share information with</h2>
          <ul>
            <li>
              <strong>Organizations you choose.</strong> Advocacy emails go to
              the organizations you select, with your name, city, and comments
              in the letter, and your email address copied.
            </li>
            <li>
              <strong>Service providers</strong> that run the site for us:
              Supabase (accounts and database), Vercel (website hosting), and
              Resend (sending email). They may only use your information to
              provide their services to us.
            </li>
            <li>
              <strong>The public</strong>, for stories and replies you post.
            </li>
            <li>
              <strong>When required by law</strong>, or to protect the safety
              of our users or others.
            </li>
          </ul>
          <p>We do not sell or rent personal information.</p>

          <h2 id="cookies">Cookies</h2>
          <p>
            We use a small number of cookies and similar browser storage that
            are needed for the site to work: they keep you logged in and
            remember your cookie choice. These are always on. We do not use
            advertising or tracking cookies. If we ever add optional cookies,
            such as visitor analytics, we will only use them if you click
            &ldquo;Accept&rdquo; on our cookie notice. You can change your
            choice at any time with the &ldquo;Cookie settings&rdquo; link in
            the footer, or by clearing your browser&apos;s cookies.
          </p>

          <h2>How long we keep information</h2>
          <p>
            We keep account information, posts, and advocacy-email records
            for as long as your account is active, or until you ask us to
            delete them. Messages sent through the contact form are kept as
            long as needed to respond and for our records.
          </p>

          <h2>Your choices and rights</h2>
          <p>
            You can ask us to show you, correct, or delete the personal
            information we hold about you, or to close your account, by
            emailing <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>. You can
            unsubscribe from updates at any time. Depending on where you live
            (for example, California or the European Union), you may have
            additional rights under local law; contact us and we will help.
            Emails we have already sent to organizations on your behalf
            cannot be recalled.
          </p>

          <h2>Security</h2>
          <p>
            We use reputable providers and reasonable safeguards to protect
            your information, but no website can guarantee complete security.
          </p>

          <h2>Children</h2>
          <p>
            PVC Voices is intended for adults. We do not knowingly collect
            information from children under 13. If you believe a child has
            given us information, contact us and we will delete it.
          </p>

          <h2>Changes to this policy</h2>
          <p>
            If we change this policy, we will update the date at the top of
            this page. Significant changes will be noted on the site.
          </p>

          <h2>Contact us</h2>
          <p>
            Questions about privacy? Email{" "}
            <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.
          </p>
        </div>
      </main>
    </>
  );
}
