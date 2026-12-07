'use client';

import { useEffect, useState } from 'react';
import { Building2, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';

export default function ContactsPage() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    title: '',
    email: '',
    phone: '',
    notes: '',
  });

  async function load() {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>('/contacts');
      setContacts(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/contacts', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setForm({ name: '', companyName: '', title: '', email: '', phone: '', notes: '' });
    await load();
  }

  async function handleDelete(id: string) {
    await apiFetch(`/contacts/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Contacts & Recruiters</h1>
          <p className="text-sm text-slate-600">
            Keep track of recruiters, hiring managers, and referrals per company.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreate}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
          >
            <h2 className="font-semibold text-slate-900">Add Contact</h2>
            <input
              required
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Company"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Title (e.g., Technical Recruiter)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Notes..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Save Contact
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Loading contacts...
              </div>
            ) : contacts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No contacts saved yet.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-semibold text-slate-900">{c.name}</div>
                          {c.title && <div className="text-xs text-slate-500">{c.title}</div>}
                        </div>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        {c.company?.name && (
                          <div className="flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            <span>{c.company.name}</span>
                          </div>
                        )}
                        {c.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            <a href={`mailto:${c.email}`} className="text-blue-600 hover:underline">
                              {c.email}
                            </a>
                          </div>
                        )}
                        {c.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            <span>{c.phone}</span>
                          </div>
                        )}
                      </div>
                      {c.notes && (
                        <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                          {c.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
