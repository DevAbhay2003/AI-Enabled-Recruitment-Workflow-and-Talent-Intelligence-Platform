'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Kanban,
  List,
  Plus,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AppDetail } from '@/components/AppDetail';
import { Navbar } from '@/components/Navbar';
import { apiFetch, Stage, STAGES, STAGE_COLORS } from '@/lib/api';

const BOARD_STAGES: Stage[] = [
  'SAVED',
  'APPLIED',
  'OA',
  'SCREEN',
  'TECH',
  'HM',
  'OFFER',
  'REJECT',
];

export default function DashboardPage() {
  const [apps, setApps] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // New application form state
  const [form, setForm] = useState({
    roleTitle: '',
    companyName: '',
    location: '',
    source: '',
    url: '',
    salaryNote: '',
    stage: 'SAVED' as Stage,
    jdText: '',
  });

  // Quick Add state
  const [quickForm, setQuickForm] = useState({ url: '', jdText: '' });
  const [csvFile, setCsvFile] = useState<File | null>(null);

  async function loadApps() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (stageFilter) params.set('stage', stageFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await apiFetch<any[]>(`/applications${qs}`);
      setApps(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApps();
  }, [stageFilter]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const quickUrl = params.get('quickUrl');
    const quickTitle = params.get('quickTitle');
    if (quickUrl || quickTitle) {
      setQuickForm({ url: quickUrl || '', jdText: quickTitle || '' });
      setShowQuickModal(true);
    }
  }, []);

  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    STAGES.forEach((s) => (map[s] = []));
    apps.forEach((a) => {
      if (!map[a.stage]) map[a.stage] = [];
      map[a.stage].push(a);
    });
    return map;
  }, [apps]);

  async function handleCreateApp(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/applications', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setShowNewModal(false);
    setForm({
      roleTitle: '',
      companyName: '',
      location: '',
      source: '',
      url: '',
      salaryNote: '',
      stage: 'SAVED',
      jdText: '',
    });
    await loadApps();
  }

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/import/quick-add', {
      method: 'POST',
      body: JSON.stringify(quickForm),
    });
    setShowQuickModal(false);
    setQuickForm({ url: '', jdText: '' });
    await loadApps();
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvFile) return;
    const fd = new FormData();
    fd.append('file', csvFile);
    await apiFetch('/import/csv', { method: 'POST', body: fd });
    setShowCsvModal(false);
    setCsvFile(null);
    await loadApps();
  }

  async function handleQuickMove(appId: string, newStage: Stage) {
    await apiFetch(`/applications/${appId}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage: newStage }),
    });
    await loadApps();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6">
        {/* Toolbar */}
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Application Pipeline</h1>
            <p className="text-sm text-slate-600">
              {apps.length} tracked {apps.length === 1 ? 'role' : 'roles'} across stages
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadApps()}
                placeholder="Search role, company..."
                className="w-52 rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">All Stages</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
              <button
                onClick={() => setViewMode('board')}
                className={`rounded-md p-1.5 ${
                  viewMode === 'board' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
                title="Kanban Board"
              >
                <Kanban className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`rounded-md p-1.5 ${
                  viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
                title="List View"
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={() => setShowCsvModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <FileSpreadsheet className="h-4 w-4" /> Import CSV
            </button>

            <button
              onClick={() => setShowQuickModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
            >
              <Zap className="h-4 w-4" /> Quick Add
            </button>

            <button
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> New Application
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading pipeline...
          </div>
        ) : viewMode === 'board' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {BOARD_STAGES.map((stage) => (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('text/plain');
                  if (id) handleQuickMove(id, stage);
                }}
                className="flex min-h-[260px] flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STAGE_COLORS[stage]}`}
                  >
                    {stage}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {grouped[stage]?.length || 0}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {grouped[stage]?.map((a) => (
                    <div
                      key={a.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', a.id)}
                      onClick={() => setSelectedId(a.id)}
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3 shadow-xs transition hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="font-semibold text-slate-900">{a.roleTitle}</div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        {a.company?.name || 'No Company'} • {a.location || 'Unspecified'}
                      </div>
                      {a.skills?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {a.skills.slice(0, 4).map((s: string) => (
                            <span
                              key={s}
                              className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{a.source || 'Direct'}</span>
                        <span>
                          {a._count?.tasks || 0} tasks • {a._count?.docs || 0} docs
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Skills</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => setSelectedId(a.id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{a.roleTitle}</td>
                    <td className="px-4 py-3 text-slate-600">{a.company?.name || '-'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          STAGE_COLORS[a.stage as Stage]
                        }`}
                      >
                        {a.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{a.location || '-'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {a.skills?.slice(0, 3).join(', ') || '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {new Date(a.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {selectedId && (
        <AppDetail
          appId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={loadApps}
        />
      )}

      {/* New Application Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateApp}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">New Job Application</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Role Title *"
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Company Name"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Location (e.g., Remote)"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Source (LinkedIn, Referral...)"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Job Posting URL"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={4}
              placeholder="Paste Job Description (keywords will be extracted automatically)..."
              value={form.jdText}
              onChange={(e) => setForm({ ...form, jdText: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Create Application
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add Modal */}
      {showQuickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleQuickAdd}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-900">Quick Add from URL / JD</h2>
            </div>
            <input
              placeholder="Job URL (e.g. https://linkedin.com/jobs/...)"
              value={quickForm.url}
              onChange={(e) => setQuickForm({ ...quickForm, url: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={5}
              placeholder="Paste job title, company, and JD text — role, company, location, and skills will be auto-filled."
              value={quickForm.jdText}
              onChange={(e) => setQuickForm({ ...quickForm, jdText: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Auto-Fill & Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCsvImport}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">Import Applications from CSV</h2>
            <p className="text-xs text-slate-600">
              Headers supported: <code>company, roleTitle, url, stage, location, source</code>
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              required
              onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
              className="w-full text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Upload & Import
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
