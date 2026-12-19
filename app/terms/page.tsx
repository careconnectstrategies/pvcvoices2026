import Link from "next/link";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "The terms for using PVC Voices, posting stories and replies, and sending advocacy emails.",
};

const UPDATED = "December 19, 2026";
const SUPPORT = "support@pvcvoices.org";

export default function TermsPage() {
  return (
    <>
      <PageHero current="Terms and Conditions" kicker="Legal" title="Terms and Conditions">
        <p>Last updated {UPDATED}</p>
      </PageHero>

      <main>
        <div className="wrap-narrow legal" style={{ paddingTop: 52, paddingBottom: 76 }}>
          <p>
            These terms apply to your use of pvcvoices.org (&ldquo;PVC
            Voices,&rdquo; &ldquo;the site&rdquo;). By using the site or
            creating an account, you agree to them. If you don&apos;t agree,
            please don&apos;t use the site.
          </p>

          <h2>Not medical advice</h2>
          <p>
            PVC Voices is a patient-run education and advocacy platform.
            Everything on the site, including articles, patient stories, and
            replies, is for general information only and is not medical
            advice, diagnosis, or treatment. Always talk to your physician or
            a qualified electrophysiologist about your own condition, and
            never ignore or delay professional medical advice because of
            something you read here. <strong>If you think you are having a
            medical emergency, call 911 or your local emergency number
            right away.</strong>
          </p>

          <h2>Your account</h2>
          <ul>
            <li>You must be at least 18 years old to create an account.</li>
            <li>Give accurate information, and keep your password private. You are responsible for activity on your account.</li>
            <li>We may suspend or close accounts that break these terms.</li>
          </ul>

          <h2>Stories and replies</h2>
          <p>
            Stories and replies are personal experiences and opinions. They
            are not checked by medical professionals and may not be accurate
            for anyone else. When you post, you confirm that the content is
            your own, is truthful to the best of your knowledge, and that you
            have the right to share it. You keep ownership of what you post,
            and you give PVC Voices permission to display, store, and share
            it on the site and in our advocacy work, such as quoting it
            without your last name.
          </p>
          <p>Please don&apos;t post anything that:</p>
          <ul>
            <li>is abusive, harassing, hateful, or threatening;</li>
            <li>shares another person&apos;s private or health information without permission;</li>
            <li>promotes products, services, or clinics, or is spam;</li>
            <li>gives medical instructions others might rely on in place of their doctor&apos;s advice;</li>
            <li>is false, misleading, or breaks the law.</li>
          </ul>
          <p>
            We may edit, hide, or remove any content, at our discretion.
            Anyone can report a story or reply with the &ldquo;Report&rdquo;
            link.
          </p>

          <h2>Advocacy emails sent on your behalf</h2>
          <p>
            Registered members can ask PVC Voices to email our advocacy
            letter to the organizations they choose. By submitting the form,
            you confirm that the name and details you give are yours and are
            accurate, and you authorize us to send the letter, including your
            name, city, and any comments you add, with your account email
            copied. Each member may email each organization once every 30
            days. We may decline, delay, or stop sending requests, for
            example to prevent spam or if an organization asks us to stop.
            We can&apos;t promise any organization will read or respond to
            the letter. PVC Voices is independent and is not affiliated with
            or endorsed by the Heart Rhythm Society, the American College of
            Cardiology, or the American Heart Association.
          </p>

          <h2>Links to other sites</h2>
          <p>
            The site links to research, guidelines, and other websites we
            don&apos;t control. We aren&apos;t responsible for their content
            or privacy practices. A link is not an endorsement.
          </p>

          <h2>Site content</h2>
          <p>
            The site&apos;s text, design, and graphics belong to PVC Voices
            or its licensors. You may share links and quote short passages
            with credit. Photos on the site are stock or AI-generated
            representative images and do not show real PVC Voices patients.
          </p>

          <h2>No warranties; limits on liability</h2>
          <p>
            The site is provided &ldquo;as is.&rdquo; We work to keep
            information accurate and cite our sources, but we can&apos;t
            guarantee that everything is complete, current, or error-free.
            To the fullest extent the law allows, PVC Voices and the people
            who run it are not liable for any loss or harm arising from your
            use of the site or reliance on its content.
          </p>

          <h2>Privacy</h2>
          <p>
            Our <Link href="/privacy">Privacy Policy</Link> explains what
            information we collect and how we use it.
          </p>

          <h2>Changes to these terms</h2>
          <p>
            We may update these terms. When we do, we&apos;ll change the date
            at the top of this page. Using the site after a change means you
            accept the updated terms.
          </p>

          <h2>Contact us</h2>
          <p>
            Questions about these terms? Email{" "}
            <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.
          </p>
        </div>
      </main>
    </>
  );
}
