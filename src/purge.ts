/* تنظيف البيانات التجريبية — مرة واحدة، بمجرد فتح التطبيق.
   بيلمس بس الحركات/الأهداف/الميزانيات اللي معرّفها بيبدأ بـ demo- أو المسجّلة في w1.demo.
   أي حاجة تانية مش بتتلمس، والحسابات نفسها مش بتتغير. */

const DEMO_KEY = 'w1.demo';
const DEMO_FLAG = 'w1.demoLoaded';

function isDemoId(value: unknown) {
    const id = String(value == null ? '' : value);
    return id.indexOf('demo-') === 0 || id.indexOf('demo_') === 0;
}

export function purgeDemoData(): number {
    try {
        const store = window.localStorage;
        if (!store) return 0;
        let removed = 0;
        const listed: Record<string, boolean> = {};
        try {
            const raw = store.getItem(DEMO_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                const ids = parsed && Array.isArray(parsed.tx) ? parsed.tx : [];
                ids.forEach((id: unknown) => { listed[String(id)] = true; });
            }
        } catch (error) { /* ignore */ }
        const drop = (item: any) => !!item && (listed[String(item.id)] === true || isDemoId(item.id));

        for (let i = store.length - 1; i >= 0; i -= 1) {
            const key = store.key(i) || '';
            if (key.indexOf('w1.tx.') !== 0) continue;
            const month = key.slice(6);
            if (!/^\d{4}-\d{2}$/.test(month)) continue;
            let list: any;
            try { list = JSON.parse(store.getItem(key) || '[]'); } catch (error) { continue; }
            if (!Array.isArray(list)) continue;
            const kept = list.filter((tx: any) => !drop(tx));
            if (kept.length === list.length) continue;
            removed += list.length - kept.length;
            store.setItem(key, JSON.stringify(kept));
        }

        ['w1.goals', 'w1.budgets'].forEach((key) => {
            try {
                const raw = store.getItem(key);
                if (!raw) return;
                const list = JSON.parse(raw);
                if (!Array.isArray(list)) return;
                const kept = list.filter((item: any) => !drop(item));
                if (kept.length !== list.length) store.setItem(key, JSON.stringify(kept));
            } catch (error) { /* ignore */ }
        });

        try {
            const raw = store.getItem('w1.index');
            if (raw) {
                const months = JSON.parse(raw);
                if (Array.isArray(months)) {
                    const kept = months.filter((month: string) => {
                        const key = 'w1.tx.' + month;
                        const stored = store.getItem(key);
                        if (stored == null) return true;
                        try {
                            const list = JSON.parse(stored);
                            return !Array.isArray(list) || list.length > 0;
                        } catch (error) { return true; }
                    });
                    if (kept.length !== months.length) store.setItem('w1.index', JSON.stringify(kept));
                }
            }
        } catch (error) { /* ignore */ }

        store.removeItem(DEMO_KEY);
        store.removeItem(DEMO_FLAG);
        return removed;
    } catch (error) { return 0; }
}
