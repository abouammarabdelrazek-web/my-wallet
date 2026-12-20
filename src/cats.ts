import { CAT_GROUPS } from './lib';

/** سجل الفئات — كل فئة ليها رقم ثابت (id) عشان تغيير الاسم ما يقطعش تاريخ الحركات. */

export const CATS_KEY = 'w1.cats';
export const CATS_VERSION_KEY = 'w1.catsVersion';
export const MIGRATE_BACKUP_KEY = 'w1.autoBackup.migrate';
export const CATS_VERSION = 1;

export type Cat = { id: string; name: string; group: string; custom?: boolean };

function safeGet(key: string) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
}

function safeSet(key: string, value: string) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}

const INCOME_CATS = ['راتب', 'إعلانات', 'شغل حر', 'استثمار', 'هدية', 'تانية'];

export function builtinCats(): Cat[] {
    const out: Cat[] = [];
    CAT_GROUPS.forEach((group, gi) => {
        group.items.forEach((item, ii) => {
            out.push({ id: 'c' + (gi + 1) + '-' + (ii + 1), name: item.name, group: group.group });
        });
    });
    INCOME_CATS.forEach((name, i) => {
        if (out.some((item) => item.name === name)) return;
        out.push({ id: 'in-' + (i + 1), name, group: 'دخل' });
    });
    return out;
}

export function readCats(): Cat[] | null {
    const raw = safeGet(CATS_KEY);
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || !parsed.length) return null;
        return parsed.filter((item: any) => item && typeof item.id === 'string' && typeof item.name === 'string');
    } catch (e) {
        return null;
    }
}

export function saveCats(cats: Cat[]) {
    safeSet(CATS_KEY, JSON.stringify(cats));
}

export function migratedVersion(): number {
    return Number(safeGet(CATS_VERSION_KEY) || 0) || 0;
}

export function markMigrated() {
    safeSet(CATS_VERSION_KEY, String(CATS_VERSION));
}

function customId(name: string, cats: Cat[]) {
    let n = 1;
    let id = 'u-' + n;
    const used = new Set(cats.map((item) => item.id));
    while (used.has(id)) { n += 1; id = 'u-' + n; }
    return id;
}

/** بصمة الأرقام: عدد الحركات، الإيرادات، المصروفات، أرصدة الحسابات، مجموع كل فئة، وعدد حركات كل شهر. */
export function fingerprint(payload: any) {
    const months = (payload && payload.tx) || {};
    const perMonth: Record<string, number> = {};
    const perAcc: Record<string, number> = {};
    const perCat: Record<string, number> = {};
    let count = 0;
    let sumIn = 0;
    let sumOut = 0;
    Object.keys(months).sort().forEach((month) => {
        const list = Array.isArray(months[month]) ? months[month] : [];
        perMonth[month] = list.length;
        list.forEach((tx: any) => {
            if (!tx || typeof tx !== 'object') return;
            count += 1;
            const amount = Number(tx.amt) || 0;
            if (tx.t === 'in') sumIn += amount;
            if (tx.t === 'out') sumOut += amount;
            if (tx.a) perAcc[tx.a] = (perAcc[tx.a] || 0) + (tx.t === 'in' ? amount : tx.t === 'out' ? -amount : 0);
            if (tx.to) perAcc[tx.to] = (perAcc[tx.to] || 0) + amount;
            const key = String(tx.c || '');
            if (key) perCat[key] = (perCat[key] || 0) + amount;
        });
    });
    const accounts = (payload && payload.accounts) || [];
    const accs = accounts.map((item: any) => `${item.id}:${item.name}:${Number(item.opening) || 0}`).sort();
    return JSON.stringify({
        count,
        sumIn: Math.round(sumIn * 100) / 100,
        sumOut: Math.round(sumOut * 100) / 100,
        perMonth,
        perAcc,
        perCat,
        accs,
    });
}

export type MigrateStats = { added: number; already: number; customs: number; cats: number };

/** بيضيف رقم الفئة لكل حركة قديمة — مفيش أي تغيير في المبلغ أو التاريخ أو أي حقل تاني. */
export function migrateCats(payload: any): { payload: any; cats: Cat[]; stats: MigrateStats } {
    const cats = readCats() || builtinCats();
    const stats: MigrateStats = { added: 0, already: 0, customs: 0, cats: 0 };
    const months = (payload && payload.tx) || {};
    const nextTx: Record<string, any[]> = {};
    Object.keys(months).forEach((month) => {
        const list = Array.isArray(months[month]) ? months[month] : [];
        nextTx[month] = list.map((tx: any) => {
            if (!tx || typeof tx !== 'object') return tx;
            if (tx.cid) { stats.already += 1; return tx; }
            const name = String(tx.c || '').trim();
            if (!name) return tx;
            let found = cats.filter((item) => item.name === name)[0];
            if (!found) {
                found = { id: customId(name, cats), name, group: 'مخصصة', custom: true };
                cats.push(found);
                stats.customs += 1;
            }
            stats.added += 1;
            return { ...tx, cid: found.id };
        });
    });
    stats.cats = cats.length;
    return { payload: { ...payload, tx: nextTx }, cats, stats };
}
