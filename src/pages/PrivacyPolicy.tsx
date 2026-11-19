
import { ArrowLeft, ShieldCheck } from "lucide-react";

interface PrivacyPolicyProps {
  onBack?: () => void;
}

function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  return (
    <div className="max-w-4xl mx-auto">

      <div className="flex items-center gap-3 mb-8">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 rounded-xl hover:bg-slate-100 transition"
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <div>
          <p className="text-sm text-violet-600 font-semibold">
            COSTASIS
          </p>
          <h1 className="text-3xl font-extrabold text-slate-800">
            Privacy Policy
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 p-6 md:p-10 shadow-sm">

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 flex items-center justify-center">
            <ShieldCheck className="text-violet-600" size={26} />
          </div>

          <div>
            <h2 className="font-bold text-lg">
              Your privacy matters
            </h2>
            <p className="text-sm text-slate-500">
              Last updated: November 15, 2026
            </p>
          </div>
        </div>

        <div className="space-y-8 text-slate-600 leading-relaxed">

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              1. Introduction
            </h2>

            <p>
              Welcome to Costasis. Costasis is an educational platform
              designed to help students and lifelong learners memorize
              definitions using interactive flashcards and the masking
              learning method.
            </p>

            <p className="mt-3">
              This Privacy Policy explains how information is handled
              when you use our website.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              2. Personal Data and Local Storage
            </h2>

            <p>
              Costasis is designed to operate entirely on your device.
              Your courses, flashcards, definitions and learning progress
              are stored locally in your browser.
            </p>

            <p className="mt-3">
              Costasis does not use a backend database to store your
              learning content. We do not require an account or login
              to use the application.
            </p>

            <p className="mt-3">
              Your locally stored learning data is not automatically
              synchronized with our servers.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              3. Analytics and Third-Party Services
            </h2>

            <p>
              Our website uses Vercel Analytics to understand website
              traffic and improve the user experience.
            </p>

            <p className="mt-3">
              This service may process technical information about
              website visits and interactions, according to its own
              privacy practices.
            </p>

            <p className="mt-3">
              For more information, please consult:
            </p>

            <a
              href="https://vercel.com/docs/analytics/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-700 underline font-medium"
            >
              Vercel Analytics Privacy Policy
            </a>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              4. Cookies and Tracking
            </h2>

            <p>
              Costasis primarily uses browser storage to save your
              learning content locally.
            </p>

            <p className="mt-3">
              Third-party services, including analytics providers,
              may use technical identifiers or similar technologies.
              Their use should be assessed according to the services
              enabled on the website and applicable regulations.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              5. Data Security and Retention
            </h2>

            <p>
              Your learning content remains in your browser&apos;s local
              storage until you delete it or clear your browser data.
            </p>

            <p className="mt-3">
              Clearing browser storage may permanently remove your
              courses, flashcards and progress.
            </p>

            <p className="mt-3">
              We recommend keeping your own backups of important
              learning materials if backup functionality is available.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              6. Your Privacy Rights
            </h2>

            <p>
              Depending on your location, you may have rights under
              applicable privacy laws, including the GDPR.
            </p>

            <p className="mt-3">
              These rights may include access to, correction of,
              deletion of, or restriction of processing of your
              personal data.
            </p>

            <p className="mt-3">
              Since learning content is stored locally, you can
              generally manage or delete it directly through your
              browser.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              7. Children&apos;s Privacy
            </h2>

            <p>
              Costasis is an educational tool. We do not knowingly
              collect personal information directly from children
              through a registration system.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              8. Changes to This Policy
            </h2>

            <p>
              We may update this Privacy Policy when our application
              or data practices change. Any updates will be published
              on this page with a revised update date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-800 mb-3">
              9. Contact
            </h2>

            <p>
              If you have questions about this Privacy Policy or
              privacy matters related to Costasis, please contact
              the website operator.
            </p>

            <p className="mt-3">
              Website:{" "}
              <a
                href="https://costasis.vercel.app/"
                className="text-violet-700 underline"
              >
                https://costasis.vercel.app/
              </a>
            </p>
          </section>

        </div>

      </div>

      <footer className="text-center text-sm text-slate-400 py-8">
        © 2026 Costasis. All rights reserved.
         <span> · Ce projet inclut du code sous licence CC BY-NC 4.0 par Alexandre Coussediere (https://github.com/AlexandreCoussediere/Costasis)</span>
      </footer>

    </div>
  );
}

export default PrivacyPolicy;
