'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Copy, Check } from 'lucide-react';
import { Navbar } from '@/components/Navbar';

export default function BookmarkletPage() {
  const [origin, setOrigin] = useState('http://localhost:3000');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  const code = `javascript:(function(){var u=encodeURIComponent(location.href);var t=encodeURIComponent(document.title);window.open('${origin}/dashboard?quickUrl='+u+'&quickTitle='+t,'_blank');})();`;

  function handleCopy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-blue-600">
            <Bookmark className="h-6 w-6" />
            <h1 className="text-2xl font-bold text-slate-900">Chrome Quick-Add Bookmarklet</h1>
          </div>
          <p className="text-sm text-slate-600">
            Drag the button below to your browser bookmarks bar or copy the snippet. Clicking it on
            any LinkedIn, Greenhouse, Lever, or company career page opens JobTracker Quick Add with
            the URL and page title pre-filled.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={code}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Bookmark className="h-4 w-4" /> + Save to JobTracker
            </a>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy Bookmarklet Code'}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
            {code}
          </pre>
        </div>
      </main>
    </div>
  );
}
