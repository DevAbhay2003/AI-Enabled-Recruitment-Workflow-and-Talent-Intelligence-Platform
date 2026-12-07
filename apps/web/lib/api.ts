export const STAGES = [
  'SAVED',
  'APPLIED',
  'OA',
  'SCREEN',
  'TECH',
  'HM',
  'OFFER',
  'ACCEPTED',
  'REJECT',
  'WITHDRAWN',
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_COLORS: Record<Stage, string> = {
  SAVED: 'bg-slate-100 text-slate-700 border-slate-200',
  APPLIED: 'bg-blue-50 text-blue-700 border-blue-200',
  OA: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  SCREEN: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  TECH: 'bg-amber-50 text-amber-700 border-amber-200',
  HM: 'bg-purple-50 text-purple-700 border-purple-200',
  OFFER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACCEPTED: 'bg-green-100 text-green-800 border-green-300',
  REJECT: 'bg-rose-50 text-rose-700 border-rose-200',
  WITHDRAWN: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

const TOKEN_KEY = 'jobtracker_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && typeof window !== 'undefined') {
    const onAuthPage =
      window.location.pathname.startsWith('/login') ||
      window.location.pathname.startsWith('/register');
    if (!onAuthPage) {
      setToken(null);
      window.location.href = '/login';
    }
  }

  if (!res.ok) {
    const errText = await res.text();
    let msg = `Request failed (${res.status})`;
    try {
      const parsed = JSON.parse(errText);
      msg = Array.isArray(parsed.message) ? parsed.message.join(', ') : parsed.message || msg;
    } catch {
      if (errText) msg = errText;
    }
    throw new Error(msg);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}
