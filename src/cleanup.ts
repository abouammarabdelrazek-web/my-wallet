/* شيل حركات التسوية القديمة مرة واحدة، من غير ما أي رصيد أو الإجمالي يتغيّر.
   الرصيد في التطبيق = رصيد البداية + الحركات، فالحركة اللي بتتشال بنزوّد/ننقص
   رصيد بداية الحساب بنفس مقدارها بالظبط.
   النسخة الأصلية (الحركات اللي اتشالت + أرصدة البداية القديمة) بتتخزن في
   w1.adjustCleanup.v1 عشان أي حاجة تترجع لو احتجنا. */

const FLAG = 'w1.adjustCleanup.v1';
const ADJUST = 'تسوية رصيد';
const ACCOUNTS_KEY = 'w1.accounts';
const INDEX_KEY = 'w1.index';

const isAdjust = (tx: any) => !!tx && (String(tx.c || '') === ADJUST || String(tx.n || '') === ADJUST);
const round2 = (value: number) => Math.round(value * 100) / 100;

export function removeAdjustmentTx(): number {
    try {
        const store = window.localStorage;
        if (!store) return 0;
        if (store.getItem(FLAG)) return 0;

        let accounts: any[] = [];
        try { accounts = JSON.parse(store.getItem(ACCOUNTS_KEY) || '[]'); } catch (error) { accounts = []; }
        if (!Array.isArray(accounts) || accounts.length === 0) return 0;

        let index: string[] = [];
        try { index = JSON.parse(store.getItem(INDEX_KEY) || '[]'); } catch (error) { index = []; }
        if (!Array.isArray(index)) index = [];

        /* كل الشهور اللي في التخزين، مش بس المفهرسة */
        const months: string[] = index.filter((month) => /^\d{4}-\d{2}$/.test(String(month)));
        for (let i = 0; i < store.length; i += 1) {
            const key = store.key(i) || '';
            if (key.indexOf('w1.tx.') !== 0) continue;
            const month = key.slice(6);
            if (!/^\d{4}-\d{2}$/.test(month)) continue;
            if (months.indexOf(month) === -1) months.push(month);
        }

        const shift: Record<string, number> = {};
        const removed: any[] = [];
        let changed = false;

        months.forEach((month) => {
            const key = 'w1.tx.' + month;
            let list: any;
            try { list = JSON.parse(store.getItem(key) || '[]'); } catch (error) { return; }
            if (!Array.isArray(list)) return;
            const drop = list.filter(isAdjust);
            if (!drop.length) return;
            const kept = list.filter((tx: any) => !isAdjust(tx));
            drop.forEach((tx: any) => {
                const amount = Number(tx.amt) || 0;
                const from = String(tx.a || '');
                if (tx.t === 'in' && from) shift[from] = (shift[from] || 0) + amount;
                if (tx.t === 'out' && from) shift[from] = (shift[from] || 0) - amount;
                if (tx.t === 'tr') {
                    if (from) shift[from] = (shift[from] || 0) - amount;
                    const to = String(tx.to || '');
                    if (to) shift[to] = (shift[to] || 0) + amount;
                }
                removed.push({ month, tx });
            });
            store.setItem(key, JSON.stringify(kept));
            changed = true;
        });

        if (!changed) {
            store.setItem(FLAG, JSON.stringify({ at: new Date().toISOString(), removed: 0, openings: {}, rows: [] }));
            return 0;
        }

        const openings: Record<string, number> = {};
        accounts.forEach((account: any) => { if (account && account.id) openings[String(account.id)] = Number(account.opening) || 0; });
        const next = accounts.map((account: any) => {
            const id = String((account && account.id) || '');
            const delta = shift[id];
            if (!delta) return account;
            return { ...account, opening: round2((Number(account.opening) || 0) + delta) };
        });
        store.setItem(ACCOUNTS_KEY, JSON.stringify(next));
        store.setItem(FLAG, JSON.stringify({
            at: new Date().toISOString(),
            removed: removed.length,
            openings,
            accounts,
            rows: removed,
        }));
        return removed.length;
    } catch (error) {
        return 0;
    }
}
