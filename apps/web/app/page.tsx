import Link from 'next/link';
import { ArrowRight, BarChart3, CalendarCheck, Kanban, Sparkles } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          Job Application Tracker Portal
        </div>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Track every application from <span className="text-blue-600">Saved</span> to{' '}
          <span className="text-emerald-600">Offer</span>.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          Organize your job search pipeline, attach tailored resumes and cover letters per role,
          schedule task reminders with ICS calendar export, import CSVs, and extract JD skills.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            Open Pipeline Board <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Kanban,
              title: 'Kanban Pipeline',
              desc: 'Move roles across Saved, Applied, OA, Screen, Tech, HM, and Offer.',
            },
            {
              icon: CalendarCheck,
              title: 'Tasks & ICS Reminders',
              desc: 'BullMQ reminder jobs and one-click .ics calendar exports.',
            },
            {
              icon: Sparkles,
              title: 'JD Skill Extraction',
              desc: 'Extract required skills and check your resume match score.',
            },
            {
              icon: BarChart3,
              title: 'Funnel Analytics',
              desc: 'Monitor weekly application velocity, response rate, and offer rate.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <Icon className="h-6 w-6 text-blue-600" />
                <h3 className="mt-3 font-semibold text-slate-900">{feat.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
