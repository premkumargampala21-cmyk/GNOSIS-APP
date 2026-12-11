import { ArrowLeft, Database, Globe, Smartphone } from 'lucide-react';

interface SetupGuideViewProps {
  onBack: () => void;
}

export function SetupGuideView({ onBack }: SetupGuideViewProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-300 min-h-[44px] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      <div className="bg-[#0b132b]/90 border border-sky-400/25 rounded-2xl p-6 sm:p-8 space-y-8 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
            GNOSIS · THE ULTIMATE KNOWLEDGE ARENA
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Platform Guide, Mobile Setup &amp; Deployment
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Instructions for persistent storage, mobile installation, and sharing GNOSIS online.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-amber-300 flex items-center gap-2">
            <Database className="w-5 h-5 text-sky-400" aria-hidden="true" />
            <span>1. Database &amp; Admin Security</span>
          </h2>
          <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1.5 leading-relaxed">
            <li>
              <strong className="text-white">Shared Persistent Store:</strong> GNOSIS persists custom
              categories, custom game/movie topics, admin topic &amp; question edits, pending
              submissions, community questions, and synced student progress &amp; achievements on the
              Express backend in <code className="font-mono text-xs">data/quizmaster-store.json</code>.
            </li>
            <li>
              <strong className="text-white">Admin Authentication:</strong> Set{' '}
              <code className="font-mono text-xs">ADMIN_PASSCODE</code> in your server environment
              variables before publishing. If unset, the Admin tab lets you claim your password once
              and stores only a salted <code className="font-mono text-xs">scrypt</code> hash on the
              server.
            </li>
          </ul>
        </section>

        <section className="space-y-3 pt-4 border-t border-sky-400/15">
          <h2 className="font-display text-lg font-bold text-amber-300 flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            <span>2. Running GNOSIS on Android &amp; Mobile</span>
          </h2>
          <ol className="list-decimal pl-5 text-sm text-slate-300 space-y-1.5 leading-relaxed">
            <li>
              <strong className="text-white">On the same Wi-Fi (Local Dev):</strong> Run{' '}
              <code className="font-mono text-xs">npm run dev</code> on your computer, find your
              local IP, and open <code className="font-mono text-xs">http://YOUR_IP:3000</code> in
              Chrome on Android.
            </li>
            <li>
              <strong className="text-white">Install on Home Screen:</strong> Open the deployed
              HTTPS URL in Chrome on Android, tap the menu, and select{' '}
              <strong className="text-white">Add to Home screen</strong> for a full-screen arena
              experience.
            </li>
          </ol>
        </section>

        <section className="space-y-3 pt-4 border-t border-sky-400/15">
          <h2 className="font-display text-lg font-bold text-amber-300 flex items-center gap-2">
            <Globe className="w-5 h-5 text-sky-400" aria-hidden="true" />
            <span>3. Publishing Online</span>
          </h2>
          <ol className="list-decimal pl-5 text-sm text-slate-300 space-y-1.5 leading-relaxed">
            <li>
              Run <code className="font-mono text-xs">npm run build</code> to generate the optimized
              production bundle in <code className="font-mono text-xs">dist/</code>.
            </li>
            <li>
              Deploy to a Node.js host with <code className="font-mono text-xs">npm start</code>,
              setting <code className="font-mono text-xs">NODE_ENV=production</code> and{' '}
              <code className="font-mono text-xs">ADMIN_PASSCODE</code>.
            </li>
            <li>
              Share your live GNOSIS link — new topics, submissions, and achievements sync seamlessly
              across phones, tablets, and desktops.
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
}
