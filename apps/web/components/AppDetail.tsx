'use client';

import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch, Stage, STAGES, STAGE_COLORS } from '@/lib/api';

interface AppDetailProps {
  appId: string;
  onClose: () => void;
  onUpdated: () => void;
}

export function AppDetail({ appId, onClose, onUpdated }: AppDetailProps) {
  const [app, setApp] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [stageNote, setStageNote] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [noteContent, setNoteContent] = useState('');
  const [jdDraft, setJdDraft] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [matchResult, setMatchResult] = useState<any>(null);
  const [docKind, setDocKind] = useState('resume');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await apiFetch(`/applications/${appId}`);
      setApp(data);
      setJdDraft(data.jdText || '');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [appId]);

  async function handleStageChange(newStage: Stage) {
    await apiFetch(`/applications/${appId}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage: newStage, note: stageNote || undefined }),
    });
    setStageNote('');
    await load();
    onUpdated();
  }

  async function handleSaveJdAndExtract() {
    await apiFetch(`/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({ jdText: jdDraft }),
    });
    await apiFetch(`/applications/${appId}/extract-skills`, { method: 'POST' });
    await load();
    onUpdated();
  }

  async function handleMatchResume() {
    if (!resumeText.trim()) return;
    const res = await apiFetch(`/applications/${appId}/match`, {
      method: 'POST',
      body: JSON.stringify({ resumeText }),
    });
    setMatchResult(res);
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await apiFetch('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: appId,
        title: taskTitle,
        dueAt: new Date(taskDue).toISOString(),
      }),
    });
    setTaskTitle('');
    await load();
    onUpdated();
  }

  async function handleToggleTask(task: any) {
    await apiFetch(`/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ done: !task.done }),
    });
    await load();
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteContent.trim()) return;
    await apiFetch('/notes', {
      method: 'POST',
      body: JSON.stringify({ applicationId: appId, content: noteContent }),
    });
    setNoteContent('');
    await load();
    onUpdated();
  }

  async function handleUploadDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('applicationId', appId);
      form.append('kind', docKind);
      form.append('file', file);
      await apiFetch('/docs/upload', { method: 'POST', body: form });
      await load();
      onUpdated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteDoc(docId: string) {
    await apiFetch(`/docs/${docId}`, { method: 'DELETE' });
    await load();
    onUpdated();
  }

  async function handleDeleteApp() {
    await apiFetch(`/applications/${appId}`, { method: 'DELETE' });
    onUpdated();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <aside className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            {app ? (
              <>
                <h2 className="text-lg font-bold text-slate-900">{app.roleTitle}</h2>
                <p className="text-sm text-slate-600">
                  {app.company?.name || 'No company'} • {app.location || 'Unspecified'}
                  {app.salaryNote ? ` • ${app.salaryNote}` : ''}
                </p>
              </>
            ) : (
              <h2 className="text-lg font-bold text-slate-900">Application Details</h2>
            )}
          </div>
          <div className="flex items-center gap-2">
            {app && (
              <button
                onClick={handleDeleteApp}
                title="Delete application"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {loading && <div className="text-sm text-slate-500">Loading details...</div>}
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          {app && (
            <>
              {/* Stage & Link */}
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STAGE_COLORS[app.stage as Stage]
                    }`}
                  >
                    {app.stage}
                  </span>
                  {app.url && (
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      Open Job Posting <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={app.stage}
                    onChange={(e) => handleStageChange(e.target.value as Stage)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        Move to {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={stageNote}
                    onChange={(e) => setStageNote(e.target.value)}
                    placeholder="Optional note on stage change..."
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              </section>

              {/* JD Keywords & Resume Matcher */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Job Description & Extracted Skills
                  </h3>
                  <button
                    onClick={handleSaveJdAndExtract}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Extract Skills
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={jdDraft}
                  onChange={(e) => setJdDraft(e.target.value)}
                  placeholder="Paste job description here to extract required keywords..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
                />

                {app.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {app.skills.map((skill: string) => (
                      <span
                        key={skill}
                        className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Resume Tailoring Match Score
                  </div>
                  <textarea
                    rows={2}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste your resume summary/skills to check ATS keyword match..."
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                  />
                  <button
                    onClick={handleMatchResume}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-100"
                  >
                    Check Match Score
                  </button>
                  {matchResult && (
                    <div className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs space-y-1">
                      <div className="font-semibold text-slate-900">
                        Match Score: {matchResult.score}%
                      </div>
                      <div className="text-emerald-700">
                        Matched: {matchResult.matchedSkills?.join(', ') || 'None'}
                      </div>
                      <div className="text-amber-700">
                        Missing: {matchResult.missingSkills?.join(', ') || 'None'}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Tasks & ICS Reminders */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Tasks & Reminders</h3>
                <form onSubmit={handleAddTask} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="e.g., Follow up with recruiter"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="datetime-local"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" /> Add
                  </button>
                </form>

                <div className="space-y-2">
                  {app.tasks?.map((t: any) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <button
                        onClick={() => handleToggleTask(t)}
                        className="flex items-center gap-2 text-left"
                      >
                        {t.done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-400" />
                        )}
                        <div>
                          <div
                            className={`text-sm font-medium ${
                              t.done ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {t.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            Due {new Date(t.dueAt).toLocaleString()}
                          </div>
                        </div>
                      </button>
                      <a
                        href={`/api/tasks/${t.id}/ics`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        <Calendar className="h-3.5 w-3.5" /> .ics
                      </a>
                    </div>
                  ))}
                  {app.tasks?.length === 0 && (
                    <p className="text-xs text-slate-500">No tasks scheduled yet.</p>
                  )}
                </div>
              </section>

              {/* Documents */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Documents</h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={docKind}
                      onChange={(e) => setDocKind(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    >
                      <option value="resume">Resume</option>
                      <option value="cover">Cover Letter</option>
                      <option value="portfolio">Portfolio</option>
                      <option value="other">Other</option>
                    </select>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload'}
                      <input type="file" className="hidden" onChange={handleUploadDoc} />
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  {app.docs?.map((d: any) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span className="font-medium text-slate-800">{d.filename}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                          {d.kind}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`/api/docs/${d.id}/download`}
                          className="text-slate-500 hover:text-blue-600"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                        <button
                          onClick={() => handleDeleteDoc(d.id)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {app.docs?.length === 0 && (
                    <p className="text-xs text-slate-500">No documents attached yet.</p>
                  )}
                </div>
              </section>

              {/* Notes */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Interview & Call Notes</h3>
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={2}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Add call notes, recruiter feedback, or prep reminders..."
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Save Note
                  </button>
                </form>

                <div className="space-y-2">
                  {app.notes?.map((n: any) => (
                    <div key={n.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-sm text-slate-800 whitespace-pre-wrap">{n.content}</p>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Company Contacts */}
              {app.company?.contacts?.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Contacts at {app.company.name}
                  </h3>
                  {app.company.contacts.map((c: any) => (
                    <div key={c.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-slate-500">
                        {c.title} {c.email ? `• ${c.email}` : ''}
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
