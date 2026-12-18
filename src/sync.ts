/** مزامنة المحفظة مع Supabase — كل مستخدم يشوف بياناته بس (RLS). */

export const SUPABASE_URL = 'https://dfvskmmbblzcllexsemg.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmdnNrbW1iYmx6Y2xsZXhzZW1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MzcyMDgsImV4cCI6MjExMzExMzIwOH0.MRjhKXYhyGICC2F5dqseBthkDH51swi4m8jy-RiXmaY';

export function syncConfigured() {
    return SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';
}

export type Session = { access: string; refresh: string; exp: number; userId: string; email: string };
export type SyncState = { rev: number; at: string; pending: boolean };

const SESSION_KEY = 'w1.session';
const SYNC_KEY = 'w1.sync';

function store(): Storage | null {
    try {
        const s = window.localStorage;
        s.getItem('w1.sync');
        return s;
    } catch (error) {
        return null;
    }
}

export function readSession(): Session | null {
    const s = store();
    if (!s) return null;
    try {
        const raw = s.getItem(SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.access || !parsed.userId) return null;
        return parsed as Session;
    } catch (error) {
        return null;
    }
}

export function saveSession(session: Session | null) {
    const s = store();
    if (!s) return;
    try {
        if (session) s.setItem(SESSION_KEY, JSON.stringify(session));
        else s.removeItem(SESSION_KEY);
    } catch (error) {
        /* ignore */
    }
}

export function readSync(): SyncState {
    const s = store();
    const empty: SyncState = { rev: 0, at: '', pending: false };
    if (!s) return empty;
    try {
        const raw = s.getItem(SYNC_KEY);
        if (!raw) return empty;
        const parsed = JSON.parse(raw);
        return {
            rev: Number(parsed && parsed.rev) || 0,
            at: (parsed && typeof parsed.at === 'string') ? parsed.at : '',
            pending: !!(parsed && parsed.pending),
        };
    } catch (error) {
        return empty;
    }
}

export function writeSync(state: SyncState) {
    const s = store();
    if (!s) return;
    try {
        s.setItem(SYNC_KEY, JSON.stringify(state));
    } catch (error) {
        /* ignore */
    }
}

async function call(path: string, init: RequestInit, access?: string) {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
    };
    if (access) headers.Authorization = `Bearer ${access}`;
    /* مهلة قصوى: طلب معلّق مايفضلش ماسك الذاكرة على موبايل ضعيف */
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => { try { controller.abort(); } catch (error) { /* ignore */ } }, 15000) : null;
    let response: Response;
    try {
        response = await fetch(`${SUPABASE_URL}${path}`, { ...init, signal: controller ? controller.signal : undefined, headers: { ...headers, ...(init.headers as Record<string, string> || {}) } });
    } finally {
        if (timer) clearTimeout(timer);
    }
    const text = await response.text();
    let data: any = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch (error) {
        data = null;
    }
    return { ok: response.ok, status: response.status, data };
}

function fromAuth(data: any, email: string): Session | null {
    if (!data || !data.access_token || !data.user || !data.user.id) return null;
    return {
        access: data.access_token,
        refresh: data.refresh_token || '',
        exp: Date.now() + (Number(data.expires_in) || 3600) * 1000,
        userId: data.user.id,
        email: data.user.email || email,
    };
}

export async function signUp(email: string, password: string) {
    const result = await call('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!result.ok) {
        const message = (result.data && (result.data.msg || result.data.error_description || result.data.message)) || '';
        if (/registered|exists/i.test(message)) return { ok: false, error: 'الإيميل ده معمول بيه حساب قبل كده — جرّب تدخل.' };
        return { ok: false, error: 'مش عرفت أعمل الحساب. اتأكد إن الإيميل صح والباسورد 6 حروف على الأقل.' };
    }
    const session = fromAuth(result.data, email);
    if (session) {
        saveSession(session);
        return { ok: true, needsConfirm: false };
    }
    return { ok: true, needsConfirm: true };
}

export async function signIn(email: string, password: string) {
    const result = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    const session = fromAuth(result.data, email);
    if (!session) return { ok: false, error: 'الإيميل أو الباسورد مش مظبوطين.' };
    saveSession(session);
    return { ok: true };
}

export async function signOut() {
    saveSession(null);
    writeSync({ rev: 0, at: '', pending: false });
}

async function fresh(): Promise<Session | null> {
    const session = readSession();
    if (!session) return null;
    if (session.exp - Date.now() > 60000) return session;
    if (!session.refresh) return session;
    const result = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: session.refresh }) });
    const next = fromAuth(result.data, session.email);
    if (!next) {
        saveSession(null);
        return null;
    }
    saveSession(next);
    return next;
}

export async function pullDoc() {
    const session = await fresh();
    if (!session) return { ok: false, error: 'مش داخل.', session: false as const };
    const result = await call(`/rest/v1/wallet_docs?select=payload,rev,updated_at&user_id=eq.${session.userId}`, { method: 'GET' }, session.access);
    if (!result.ok) return { ok: false, error: 'مش عرفت أجيب بياناتك من السحابة.', session: true as const };
    const row = Array.isArray(result.data) ? result.data[0] : null;
    return { ok: true, session: true as const, row: row || null };
}

export async function pushDoc(payload: unknown, baseRev: number) {
    const session = await fresh();
    if (!session) return { ok: false, conflict: false, error: 'مش داخل.' };
    const body = JSON.stringify({ user_id: session.userId, payload, rev: baseRev + 1, updated_at: new Date().toISOString() });
    const headers = { Prefer: baseRev === 0 ? 'resolution=merge-duplicates,return=representation' : 'return=representation' };
    const path = baseRev === 0
        ? '/rest/v1/wallet_docs?on_conflict=user_id'
        : `/rest/v1/wallet_docs?user_id=eq.${session.userId}&rev=eq.${baseRev}`;
    const result = await call(path, { method: baseRev === 0 ? 'POST' : 'PATCH', body, headers }, session.access);
    if (result.status === 409) return { ok: false, conflict: true, error: 'في نسخة أحدث من جهاز تاني.' };
    if (!result.ok) return { ok: false, conflict: false, error: 'مش عرفت أرفع بياناتك.' };
    const rows = Array.isArray(result.data) ? result.data : [];
    if (baseRev > 0 && rows.length === 0) return { ok: false, conflict: true, error: 'في نسخة أحدث من جهاز تاني.' };
    return { ok: true, conflict: false, rev: baseRev + 1 };
}
