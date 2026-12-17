import { Metadata } from "next";
import Link from "next/link";
import { SITE_URL , DEFAULT_OG_IMAGE } from "@/lib/constants/site";

export const metadata: Metadata = {
  title: "Privacy Policy | The Halal Explorer",
  description: "Privacy policy for The Halal Explorer. How we collect, use, and protect your information.",
  keywords: ["privacy", "The Halal Explorer", "data", "cookies"],
  alternates: { canonical: `${SITE_URL}/privacy` },
  openGraph: {
    images: [DEFAULT_OG_IMAGE],
    title: "Privacy Policy | The Halal Explorer",
    description: "Privacy policy for The Halal Explorer website.",
    url: `${SITE_URL}/privacy`,
  },
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      <h1 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white mb-8">
        Privacy Policy
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        Last updated: December 2026
      </p>

      <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-4">1. Introduction</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            The Halal Explorer (&quot;we&quot;, &quot;our&quot;) respects your privacy. This policy describes how we may collect, use, and protect information when you visit our website.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-4">2. Information We Collect</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            We may collect information you provide (e.g. when you contact us, subscribe to a newsletter, send an inquiry about a package or apply to list your agency), and automatically collected information such as IP address, browser type, and usage data. We use cookies and similar technologies to improve the site and for analytics, including Google Analytics (loaded through Google Tag Manager) and Vercel Analytics.
          </p>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4">
            To stop spam, our inquiry and agency forms store a one-way, salted hash of your IP address rather than the address itself, and use it only to limit how many forms can be sent from one connection.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-4">3. How We Use Information</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            We use collected information to operate and improve the site, respond to inquiries, send newsletters if you have opted in, and analyze site usage. We may use third-party services (e.g. analytics, advertising) that have their own privacy practices. If we display ads through Google AdSense, Google and its partners may use cookies to serve ads based on your visits to this site and other sites on the Internet. You can opt out of personalized advertising by visiting{" "}
            <a href="https://www.google.com/settings/ads" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
              Google Ads Settings
            </a>.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-4">4. Sharing and Disclosure</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            We do not sell your personal information. We may share data with service providers who assist in operating the site, or when required by law.
          </p>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4">
            <strong>Package inquiries.</strong> When you send an inquiry about a package (for example Umrah, Hajj, a family tour or a holiday), we share the details you enter (your name, phone number, email if given, number of travellers, preferred month and message) with the agency that listed that package, by email and in the agency's private portal, so they can contact you. The agency then handles your information under its own privacy policy. We keep a copy of each inquiry to track how many inquiries each agency receives. Packages are sold by the agency, not by The Halal Explorer.
          </p>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4">
            <strong>Agency applications.</strong> When a travel agency applies to list packages, we use the details it gives us (including the contact person&apos;s name, phone number and email, and the agency&apos;s licence number) to review the application and to send it inquiries. We never show the agency&apos;s email, contact person or contact phone on the site. Once approved, the agency&apos;s name, city, description, website and any WhatsApp number it gives us for travellers are shown publicly on its agency page. Approved agencies sign in to their portal with a one-time link sent to their email; we set one essential cookie to keep them signed in for up to 30 days and record when they last signed in.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-4">5. Your Rights</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Depending on your location, you may have rights to access, correct, or delete your data, or to opt out of certain processing. Contact us via our <Link href="/contact" className="text-primary hover:underline">Contact</Link> page to exercise these rights.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-4">6. Contact</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            For privacy-related questions, please use our <Link href="/contact" className="text-primary hover:underline">Contact</Link> page.
          </p>
        </section>
      </div>
    </div>
  );
}
