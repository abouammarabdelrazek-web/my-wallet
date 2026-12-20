/* استرجاع بعد التنظيف: بيرجّع حركات «تسوية رصيد» اللي اتشالت وأرصدة البداية القديمة،
   وبيصلّح فهرس الشهور لو الشهور موجودة في التخزين ومش ظاهرة في التطبيق.
   مابيشيلش أي حركة، ومابيكتبش حاجة لو كل حاجة سليمة. */

const UNDO_FLAG = 'w1.recover.dropAdjust.v2';
const SNAP_FLAG = 'w1.recover.snapshots.v1';
const CLEAN_KEY = 'w1.adjustCleanup.v1';
const ACCOUNTS_KEY = 'w1.accounts';
const INDEX_KEY = 'w1.index';

const round2 = (value: number) => Math.round(value * 100) / 100;

function readJson(store: Storage, key: string): any {
    try {
        const raw = store.getItem(key);
        return raw == null ? null : JSON.parse(raw);
    } catch (error) { return null; }
}

function monthKeys(store: Storage): string[] {
    const list: string[] = [];
    for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i) || '';
        if (key.indexOf('w1.tx.') !== 0) continue;
        const month = key.slice(6);
        if (/^\d{4}-\d{2}$/.test(month) && list.indexOf(month) === -1) list.push(month);
    }
    return list;
}

function monthRows(store: Storage, month: string): any[] {
    const list = readJson(store, 'w1.tx.' + month);
    return Array.isArray(list) ? list : [];
}

function countRows(store: Storage) {
    let total = 0;
    const per: Record<string, number> = {};
    monthKeys(store).forEach((month) => {
        const rows = monthRows(store, month);
        per[month] = rows.length;
        total += rows.length;
    });
    return { total, per };
}

/* ١) أي شهر فيه حركات في التخزين لازم يكون في الفهرس، وإلا التطبيق ما بيقراهوش */
export function ensureIndex(): number {
    try {
        const store = window.localStorage;
        if (!store) return 0;
        const index = readJson(store, INDEX_KEY);
        const months = Array.isArray(index) ? index.filter((month: any) => /^\d{4}-\d{2}$/.test(String(month))) : [];
        let added = 0;
        monthKeys(store).forEach((month) => {
            if (months.indexOf(month) !== -1) return;
            if (!monthRows(store, month).length) return;
            months.push(month);
            added += 1;
        });
        if (added) store.setItem(INDEX_KEY, JSON.stringify(months.sort()));
        return added;
    } catch (error) { return 0; }
}

/* ٢) تراجع عن التنظيف: الحركات اللي اتشالت ترجع، وأرصدة البداية ترجع لقيمها القديمة */
export function dropAdjustments(): number {
    try {
        const store = window.localStorage;
        if (!store) return 0;
        if (store.getItem(UNDO_FLAG)) return 0;
        const clean = readJson(store, CLEAN_KEY);
        if (!clean || !Array.isArray(clean.rows)) { store.setItem(UNDO_FLAG, JSON.stringify({ at: new Date().toISOString(), dropped: 0 })); return 0; }

        /* بنشيل بس الحركات اللي معرّفها موجود في نسخة التنظيف — مفيش أي مطابقة بالأسماء */
        const ids: Record<string, boolean> = {};
        const byMonth: Record<string, any[]> = {};
        clean.rows.forEach((row: any) => {
            const month = row && row.month ? String(row.month) : '';
            const tx = row && row.tx ? row.tx : null;
            if (!month || !tx || !tx.id) return;
            ids[String(tx.id)] = true;
            if (!byMonth[month]) byMonth[month] = [];
            byMonth[month].push(tx);
        });

        const shift: Record<string, number> = {};
        let dropped = 0;
        Object.keys(byMonth).forEach((month) => {
            const rows = monthRows(store, month);
            const gone = rows.filter((tx: any) => tx && ids[String(tx.id)]);
            if (!gone.length) return;
            store.setItem('w1.tx.' + month, JSON.stringify(rows.filter((tx: any) => !(tx && ids[String(tx.id)]))));
            dropped += gone.length;
            gone.forEach((tx: any) => {
                const amount = Number(tx.amt) || 0;
                const from = String(tx.a || '');
                if (tx.t === 'in' && from) shift[from] = (shift[from] || 0) + amount;
                if (tx.t === 'out' && from) shift[from] = (shift[from] || 0) - amount;
                if (tx.t === 'tr') {
                    if (from) shift[from] = (shift[from] || 0) - amount;
                    const to = String(tx.to || '');
                    if (to) shift[to] = (shift[to] || 0) + amount;
                }
            });
        });

        /* عشان الرصيد اللي هو شايفه ما يتغيّرش: رصيد البداية بيتحرك بنفس مقدار اللي اتشال */
        if (dropped) {
            const current = readJson(store, ACCOUNTS_KEY);
            const list = Array.isArray(current) ? current.map((account: any) => {
                const id = String((account && account.id) || '');
                const delta = shift[id];
                if (!delta) return account;
                return { ...account, opening: round2((Number(account.opening) || 0) + delta) };
            }) : [];
            if (list.length) store.setItem(ACCOUNTS_KEY, JSON.stringify(list));
        }

        store.setItem(UNDO_FLAG, JSON.stringify({ at: new Date().toISOString(), dropped }));
        ensureIndex();
        return dropped;
    } catch (error) { return 0; }
}

/* ٣) لو لسه ناقص حركات عن أي نسخة احتياطية كاملة، نرجّعها من النسخة
      ونزوّد/ننقص رصيد البداية بالفرق عشان الإجمالي اللي هو شايفه ما يتغيّرش */
export function mergeSnapshots(): number {
    try {
        const store = window.localStorage;
        if (!store) return 0;
        if (store.getItem(SNAP_FLAG)) return 0;

        const now = countRows(store);
        let best: { key: string; total: number; payload: any } | null = null;
        ['w1.autoBackup', 'w1.autoBackup.migrate', CLEAN_KEY].forEach((key) => {
            const snap = readJson(store, key);
            const payload = snap && snap.payload ? snap.payload : null;
            if (!payload || !payload.tx || typeof payload.tx !== 'object') return;
            let total = 0;
            Object.keys(payload.tx).forEach((month) => { if (Array.isArray(payload.tx[month])) total += payload.tx[month].length; });
            if (!best || total > best.total) best = { key, total, payload };
        });
        const chosen = best as { key: string; total: number; payload: any } | null;
        if (!chosen || chosen.total <= now.total) {
            store.setItem(SNAP_FLAG, JSON.stringify({ at: new Date().toISOString(), restored: 0, from: chosen ? chosen.key : '' }));
            return 0;
        }

        const shift: Record<string, number> = {};
        let restored = 0;
        const months = Object.keys(chosen.payload.tx);
        months.forEach((month) => {
            if (!/^\d{4}-\d{2}$/.test(month)) return;
            const rows = monthRows(store, month);
            const have: Record<string, boolean> = {};
            rows.forEach((tx: any) => { if (tx && tx.id) have[String(tx.id)] = true; });
            const back = (chosen.payload.tx[month] || []).filter((tx: any) => tx && tx.id && !have[String(tx.id)]);
            if (!back.length) return;
            store.setItem('w1.tx.' + month, JSON.stringify(rows.concat(back)));
            restored += back.length;
            back.forEach((tx: any) => {
                const amount = Number(tx.amt) || 0;
                const from = String(tx.a || '');
                if (tx.t === 'in' && from) shift[from] = (shift[from] || 0) + amount;
                if (tx.t === 'out' && from) shift[from] = (shift[from] || 0) - amount;
                if (tx.t === 'tr') {
                    if (from) shift[from] = (shift[from] || 0) - amount;
                    const to = String(tx.to || '');
                    if (to) shift[to] = (shift[to] || 0) + amount;
                }
            });
        });

        if (restored) {
            const accounts = readJson(store, ACCOUNTS_KEY);
            const list = Array.isArray(accounts) ? accounts.map((account: any) => {
                const id = String((account && account.id) || '');
                const delta = shift[id];
                if (!delta) return account;
                return { ...account, opening: round2((Number(account.opening) || 0) - delta) };
            }) : [];
            if (list.length) store.setItem(ACCOUNTS_KEY, JSON.stringify(list));
        }
        ensureIndex();
        store.setItem(SNAP_FLAG, JSON.stringify({ at: new Date().toISOString(), restored, from: chosen.key }));
        return restored;
    } catch (error) { return 0; }
}

export function recoverData() {
    try {
        ensureIndex();
        dropAdjustments();
        mergeSnapshots();
        ensureIndex();
    } catch (error) { /* ignore */ }
}

/* ------------------------------------------------------------------ مسح التسويات */
const ADJUST_NAME = 'تسوية رصيد';

/* بتشيل أي حركة اسمها «تسوية رصيد» (أو معرّفها مسجل في نسخة التنظيف)،
   وبتعدّل رصيد بداية الحساب بنفس مقدارها عشان الرصيد اللي هو شايفه ما يتغيّرش.
   بتشتغل كل مرة يفتح التطبيق، ولو مفيش تسويات مابتكتبش أي حاجة. */
export function purgeAdjustments(): number {
    try {
        const store = window.localStorage;
        if (!store) return 0;

        const clean = readJson(store, CLEAN_KEY);
        const ids: Record<string, boolean> = {};
        if (clean && Array.isArray(clean.rows)) {
            clean.rows.forEach((row: any) => { if (row && row.tx && row.tx.id) ids[String(row.tx.id)] = true; });
        }
        const isAdjust = (tx: any) => !!tx && (String(tx.c || '') === ADJUST_NAME || String(tx.n || '') === ADJUST_NAME || ids[String(tx.id)] === true);

        const shift: Record<string, number> = {};
        let dropped = 0;

        monthKeys(store).forEach((month) => {
            const rows = monthRows(store, month);
            if (!rows.length) return;
            const gone = rows.filter(isAdjust);
            if (!gone.length) return;
            store.setItem('w1.tx.' + month, JSON.stringify(rows.filter((tx: any) => !isAdjust(tx))));
            dropped += gone.length;
            gone.forEach((tx: any) => {
                const amount = Number(tx.amt) || 0;
                const from = String(tx.a || '');
                if (tx.t === 'in' && from) shift[from] = (shift[from] || 0) + amount;
                if (tx.t === 'out' && from) shift[from] = (shift[from] || 0) - amount;
                if (tx.t === 'tr') {
                    if (from) shift[from] = (shift[from] || 0) - amount;
                    const to = String(tx.to || '');
                    if (to) shift[to] = (shift[to] || 0) + amount;
                }
            });
        });

        if (!dropped) return 0;

        const accounts = readJson(store, ACCOUNTS_KEY);
        const list = Array.isArray(accounts) ? accounts.map((account: any) => {
            const id = String((account && account.id) || '');
            const delta = shift[id];
            if (!delta) return account;
            return { ...account, opening: round2((Number(account.opening) || 0) + delta) };
        }) : [];
        if (list.length) store.setItem(ACCOUNTS_KEY, JSON.stringify(list));

        store.setItem('w1.recover.purgeAdjust.v3', JSON.stringify({ at: new Date().toISOString(), dropped }));
        return dropped;
    } catch (error) { return 0; }
}
