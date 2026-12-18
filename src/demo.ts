import { Tx, monthOf, newId, todayISO } from './store';

/* بيانات تجريبية للتجربة — كلها بمعرّفات تبدأ بـ demo- عشان تتشال في مرة واحدة */

const DEMO_KEY = 'w1.demo';

type DemoIds = { tx: string[]; goals: string[]; budgets: string[] };

export function readDemo(): DemoIds | null {
    try {
        const raw = window.localStorage.getItem(DEMO_KEY);
        return raw ? (JSON.parse(raw) as DemoIds) : null;
    } catch (error) { return null; }
}

function writeDemo(ids: DemoIds | null) {
    try {
        if (ids) window.localStorage.setItem(DEMO_KEY, JSON.stringify(ids));
        else window.localStorage.removeItem(DEMO_KEY);
    } catch (error) { /* ignore */ }
}

function daysAgo(days: number) {
    const now = new Date();
    now.setDate(now.getDate() - days);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

type Row = { d: number; t: 'in' | 'out' | 'tr'; amt: number; a: string; to?: string; c?: string; n?: string };

const ROWS: Row[] = [
    { d: 28, t: 'in', amt: 18000, a: 'cash', c: 'راتب', n: 'راتب الشهر' },
    { d: 27, t: 'out', amt: 320, a: 'cash', c: 'مطاعم', n: 'عشاء برة' },
    { d: 26, t: 'out', amt: 830, a: 'card', c: 'سوبر ماركت', n: 'مشتريات البيت' },
    { d: 25, t: 'out', amt: 420, a: 'cash', c: 'كهربا', n: 'فاتورة الكهربا' },
    { d: 24, t: 'out', amt: 260, a: 'card', c: 'إنترنت المنزل', n: 'باقة النت' },
    { d: 22, t: 'out', amt: 180, a: 'cash', c: 'قهوة', n: 'قهوة مع الشغل' },
    { d: 21, t: 'tr', amt: 1500, a: 'cash', to: 'card', n: 'تحويل للكارت' },
    { d: 20, t: 'out', amt: 350, a: 'card', c: 'بنزين', n: 'تفويلة' },
    { d: 19, t: 'out', amt: 220, a: 'card', c: 'سينما', n: 'تذاكر سينما' },
    { d: 18, t: 'in', amt: 3500, a: 'cash', c: 'شغل حر', n: 'مشروع فريلانس' },
    { d: 17, t: 'out', amt: 640, a: 'card', c: 'ملابس', n: 'هدوم جديدة' },
    { d: 16, t: 'out', amt: 95, a: 'cash', c: 'مواصلات', n: 'مشاوير' },
    { d: 15, t: 'tr', amt: 250, a: 'cash', to: 'u-etisalat', n: 'شحن محفظة اتصالات' },
    { d: 14, t: 'out', amt: 175, a: 'cash', c: 'أدوية', n: 'صيدلية' },
    { d: 13, t: 'out', amt: 410, a: 'card', c: 'مطاعم', n: 'عزومة' },
    { d: 12, t: 'tr', amt: 150, a: 'cash', to: 'u-vodafone', n: 'شحن محفظة فودافون' },
    { d: 11, t: 'out', amt: 1200, a: 'card', c: 'إيجار', n: 'إيجار الشهر' },
    { d: 10, t: 'out', amt: 75, a: 'cash', c: 'قهوة', n: 'قهوة الصبح' },
    { d: 9, t: 'out', amt: 265, a: 'cash', c: 'سوبر ماركت', n: 'طلبات سريعة' },
    { d: 8, t: 'in', amt: 900, a: 'fawry', c: 'إعلانات', n: 'إعلانات صفحة' },
    { d: 7, t: 'out', amt: 190, a: 'card', c: 'مواصلات', n: 'أوبر' },
    { d: 6, t: 'tr', amt: 800, a: 'cash', to: 'invest', n: 'تحويل للاستثمار' },
    { d: 5, t: 'out', amt: 145, a: 'cash', c: 'خضار وفاكهة', n: 'خضار وفاكهة' },
    { d: 4, t: 'out', amt: 380, a: 'card', c: 'أثاث', n: 'مستلزمات البيت' },
    { d: 3, t: 'out', amt: 60, a: 'cash', c: 'مواصلات', n: 'مترو' },
    { d: 2, t: 'out', amt: 240, a: 'cash', c: 'مطاعم', n: 'فطار' },
    { d: 1, t: 'out', amt: 130, a: 'card', c: 'مخبوزات', n: 'مخبوزات' },
];

export function buildDemo(accountIds: string[], walletId?: { etisalat?: string; vodafone?: string }) {
    const has = (id: string) => accountIds.indexOf(id) !== -1;
    const fix = (id?: string) => {
        if (!id) return id;
        if (id === 'u-etisalat') return walletId && walletId.etisalat ? walletId.etisalat : id;
        if (id === 'u-vodafone') return walletId && walletId.vodafone ? walletId.vodafone : id;
        return id;
    };
    const tx: Tx[] = ROWS.map((row) => ({ ...row, a: fix(row.a) as string, to: fix(row.to) }))
        .filter((row) => has(row.a) && (!row.to || has(row.to)))
        .map((row) => {
            const id = 'demo-' + newId('t');
            return { id, d: daysAgo(row.d), t: row.t, amt: row.amt, a: row.a, to: row.to, c: row.c, n: row.n } as Tx;
        });
    const goal = { id: 'demo-goal-1', title: 'لابتوب جديد', target: 40000, saved: 9500, d: daysAgo(-60) };
    const budgets = [
        { id: 'demo-budget-1', cat: 'أكل وشرب', limit: 3000 },
        { id: 'demo-budget-2', cat: 'مواصلات', limit: 1200 },
    ];
    return { tx, goal, budgets };
}

export function saveDemoIds(tx: Tx[], goals: string[], budgets: string[]) {
    const prev = readDemo();
    writeDemo({
        tx: (prev ? prev.tx : []).concat(tx.map((item) => item.id)),
        goals: (prev ? prev.goals : []).concat(goals),
        budgets: (prev ? prev.budgets : []).concat(budgets),
    });
}

export function clearDemoIds() {
    writeDemo(null);
}

export { todayISO, monthOf };
