import { useEffect, useRef, useState } from 'react';
import * as S from './sync';

export type SyncStatus = 'off' | 'out' | 'syncing' | 'synced' | 'pending' | 'error' | 'conflict';


export const mergeList = (localList: any[], remoteList: any[]) => {
    const map = new Map<string, any>();
    (remoteList || []).forEach((item, i) => { if (item && typeof item === 'object') map.set(String(item.id || ('r' + i)), item); });
    (localList || []).forEach((item, i) => {
        if (!item || typeof item !== 'object') return;
        const key = String(item.id || ('l' + i));
        if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values());
};

export const mergeDoc = (local: any, remote: any) => {
    if (!local) return remote;
    if (!remote) return local;
    const accounts = mergeList(local.accounts || [], remote.accounts || []);
    const months = Array.from(new Set([...Object.keys(remote.tx || {}), ...Object.keys(local.tx || {})]));
    const tx: any = {};
    months.forEach((month) => { tx[month] = mergeList((local.tx || {})[month] || [], (remote.tx || {})[month] || []); });
    const le = local.extra || {};
    const re = remote.extra || {};
    const extra: any = { ...re };
    Object.keys(le).forEach((key) => {
        const a = le[key];
        const b = re[key];
        if (Array.isArray(a) && Array.isArray(b)) extra[key] = mergeList(a, b);
        else if (b === undefined) extra[key] = a;
    });
    return { ...remote, accounts, tx, extra };
};

export function useSync(ready: boolean, payload: unknown, restore: (data: any) => void) {
    const initial = S.readSession();
    const [email, setEmail] = useState(initial ? initial.email : '');
    const [status, setStatus] = useState<SyncStatus>(S.syncConfigured() ? (initial ? 'syncing' : 'out') : 'off');
    const [error, setError] = useState('');
    const [at, setAt] = useState(S.readSync().at);
    const [busy, setBusy] = useState(false);
    const payloadRef = useRef(payload);
    const lastPushed = useRef('');
    const baseRev = useRef(S.readSync().rev);
    const armed = useRef(false);
    const remoteRef = useRef<any>(null);

    const mark = (next: SyncStatus, when?: string) => {
        setStatus(next);
        if (when !== undefined) setAt(when);
    };

    const isPristine = (doc: any) => {
        if (!doc) return true;
        const accounts = Array.isArray(doc.accounts) ? doc.accounts : [];
        const months = doc.tx && typeof doc.tx === 'object' ? doc.tx : {};
        let txs = 0;
        Object.keys(months).forEach((key) => { if (Array.isArray(months[key])) txs += months[key].length; });
        const hasMoney = accounts.some((item: any) => Number(item && item.opening));
        return txs === 0 && !hasMoney;
    };

    const push = async (force = false) => {
        const json = JSON.stringify(payloadRef.current);
        if (isPristine(payloadRef.current)) {
            const check = await S.pullDoc();
            if (check.ok && check.row && !isPristine(check.row.payload)) {
                restore(check.row.payload);
                baseRev.current = Number(check.row.rev) || 0;
                S.writeSync({ rev: baseRev.current, at: check.row.updated_at, pending: false });
                lastPushed.current = JSON.stringify(check.row.payload);
                mark('synced', check.row.updated_at);
                setError('');
                return;
            }
        }
        const pending = S.readSync().pending;
        if (!force && json === lastPushed.current && !pending) return;
        setBusy(true);
        try {
            const result = await S.pushDoc(payloadRef.current, force ? baseRev.current : baseRev.current);
            if (result.ok) {
                baseRev.current = Number(result.rev) || baseRev.current + 1;
                lastPushed.current = json;
                const when = new Date().toISOString();
                S.writeSync({ rev: baseRev.current, at: when, pending: false });
                mark('synced', when);
                setError('');
            } else if (result.conflict) {
                const pulled = await S.pullDoc();
                if (pulled.ok && pulled.row) {
                    remoteRef.current = pulled.row;
                    baseRev.current = Number(pulled.row.rev) || baseRev.current;
                    S.writeSync({ rev: baseRev.current, at: pulled.row.updated_at, pending: true });
                    mark('conflict');
                    setError('في نسخة أحدث من جهاز تاني.');
                } else if (pulled.ok) {
                    // الصف مش موجود في السحابة — نرفع نسختنا من الأول
                    baseRev.current = 0;
                    const retry = await S.pushDoc(payloadRef.current, 0);
                    if (retry.ok) {
                        baseRev.current = Number(retry.rev) || 1;
                        lastPushed.current = json;
                        const when = new Date().toISOString();
                        S.writeSync({ rev: baseRev.current, at: when, pending: false });
                        mark('synced', when);
                        setError('');
                    } else {
                        mark('pending');
                        setError(retry.error || '');
                    }
                } else {
                    mark('pending');
                    setError('مش عرفت أتحقق من السحابة.');
                }
            } else {
                mark('pending');
                S.writeSync({ rev: baseRev.current, at: S.readSync().at, pending: true });
                setError(result.error || '');
            }
        } catch (failure) {
            mark('pending');
            S.writeSync({ rev: baseRev.current, at: S.readSync().at, pending: true });
            setError('النت واقف — هرفع أول ما يرجع.');
        } finally {
            setBusy(false);
        }
    };

    useEffect(() => {
        if (!ready || !S.syncConfigured() || armed.current) return;
        armed.current = true;
        const session = S.readSession();
        if (!session) { mark('out'); return; }
        (async () => {
            try {
                const pulled = await S.pullDoc();
                if (!pulled.ok) { mark('error'); setError(pulled.error || ''); return; }
                const local = S.readSync();
                if (pulled.row) baseRev.current = Number(pulled.row.rev) || 0;
                if (pulled.row && Number(pulled.row.rev) > local.rev && !local.pending) {
                    /* ضم مش استبدال: عمر ما نسخة السحابة تمسح حركة موجودة على الجهاز */
                    try { localStorage.setItem('w1.autoBackup', JSON.stringify({ at: new Date().toISOString(), why: 'pull', payload: payloadRef.current })); } catch (e) { /* ignore */ }
                    restore(mergeDoc(payloadRef.current, pulled.row.payload));
                    S.writeSync({ rev: baseRev.current, at: pulled.row.updated_at, pending: false });
                    mark('synced', pulled.row.updated_at);
                    lastPushed.current = '';
                    return;
                }
                if (!pulled.row && local.rev > 0) { baseRev.current = 0; await push(true); return; }
                if (local.pending) { await push(true); return; }
                lastPushed.current = JSON.stringify(payloadRef.current);
                mark('synced', local.at);
            } catch (failure) {
                mark('pending');
                setError('النت واقف — هرفع أول ما يرجع.');
            }
        })();
    }, [ready]);

    useEffect(() => {
        payloadRef.current = payload;
        if (!ready || !S.syncConfigured() || !armed.current || !S.readSession()) return;
        const json = JSON.stringify(payload);
        if (json === lastPushed.current) return;
        const timer = setTimeout(() => { push(); }, 1200);
        return () => clearTimeout(timer);
    }, [payload, ready]);

    useEffect(() => {
        if (!S.syncConfigured()) return;
        const onOnline = () => { if (S.readSession()) push(true); };
        window.addEventListener('online', onOnline);
        return () => window.removeEventListener('online', onOnline);
    }, []);

    const enter = async (mode: 'in' | 'up', mail: string, password: string) => {
        setBusy(true);
        setError('');
        try {
            const result = mode === 'in' ? await S.signIn(mail, password) : await S.signUp(mail, password);
            if (!result.ok) { setError((result as any).error || ''); setBusy(false); return { ok: false, error: (result as any).error || '' }; }
            if ((result as any).needsConfirm) {
                setError('بعتلك إيميل تأكيد — افتحه واضغط اللينك وبعدين ادخل.');
                setBusy(false);
                mark('out');
                return { ok: false, error: 'بعتلك إيميل تأكيد — افتحه واضغط اللينك وبعدين ادخل.' };
            }
            setEmail(mail);
            armed.current = true;
            baseRev.current = S.readSync().rev;
            const pulled = await S.pullDoc();
            if (pulled.ok && pulled.row) {
                const local = payloadRef.current;
                try { localStorage.setItem('w1.autoBackup', JSON.stringify({ at: new Date().toISOString(), why: 'signin', payload: local })); } catch (e) { /* ignore */ }
                const next = isPristine(local) ? pulled.row.payload : mergeDoc(local, pulled.row.payload);
                restore(next);
                baseRev.current = Number(pulled.row.rev) || 0;
                S.writeSync({ rev: baseRev.current, at: pulled.row.updated_at, pending: false });
                const sent = await S.pushDoc(next, baseRev.current);
                if (sent.ok) {
                    baseRev.current = Number(sent.rev) || baseRev.current + 1;
                    S.writeSync({ rev: baseRev.current, at: new Date().toISOString(), pending: false });
                }
                lastPushed.current = JSON.stringify(next);
                mark('synced', pulled.row.updated_at);
            } else if (pulled.ok) {
                mark('synced');
                await push(true);
            } else {
                mark('error');
                setError(pulled.error || '');
            }
        } catch (failure) {
            setError('النت واقف دلوقتي — جرّب تاني بعد شوية.');
            mark('pending');
            return { ok: false, error: 'النت واقف دلوقتي — جرّب تاني بعد شوية.' };
        } finally {
            setBusy(false);
        }
        return { ok: true };
    };

    const leave = async () => {
        await S.signOut();
        setEmail('');
        baseRev.current = 0;
        lastPushed.current = '';
        mark('out');
    };

    const openRemote = () => {
        if (!remoteRef.current) return;
        restore(remoteRef.current.payload);
        S.writeSync({ rev: baseRev.current, at: remoteRef.current.updated_at, pending: false });
        lastPushed.current = JSON.stringify(remoteRef.current.payload);
        mark('synced', remoteRef.current.updated_at);
        setError('');
    };

    const pullForce = async () => {
        setBusy(true);
        setError('');
        try {
            const pulled = await S.pullDoc();
            if (!pulled.ok) { setError(pulled.error || 'مش عرفت أجيب بياناتك من السحابة.'); return false; }
            if (!pulled.row) { setError('مفيش نسخة محفوظة على السحابة للحساب ده.'); return false; }
            const before = payloadRef.current;
            try { localStorage.setItem('w1.autoBackup', JSON.stringify({ at: new Date().toISOString(), payload: before })); } catch (e) { /* ignore */ }
            const merged = mergeDoc(before, pulled.row.payload);
            restore(merged);
            baseRev.current = Number(pulled.row.rev) || 0;
            S.writeSync({ rev: baseRev.current, at: pulled.row.updated_at, pending: false });
            const sent = await S.pushDoc(merged, baseRev.current);
            if (sent.ok) {
                baseRev.current = Number(sent.rev) || baseRev.current + 1;
                lastPushed.current = JSON.stringify(merged);
                S.writeSync({ rev: baseRev.current, at: new Date().toISOString(), pending: false });
            } else {
                lastPushed.current = JSON.stringify(pulled.row.payload);
            }
            mark('synced', pulled.row.updated_at);
            return true;
        } catch (failure) {
            setError('النت واقف — جرّب تاني.');
            return false;
        } finally {
            setBusy(false);
        }
    };

    return { status, email, error, at, busy, clearError: () => setError(''), pullForce, signIn: (m: string, p: string) => enter('in', m, p), signUp: (m: string, p: string) => enter('up', m, p), leave, syncNow: () => push(true), openRemote };
}
