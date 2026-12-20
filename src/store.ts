import { useEffect, useMemo, useRef, useState } from 'react';
import { readSession } from './sync';
import { useLocalState } from './ui';

export type Account = { id: string; name: string; opening: number; color?: string };
export type Tx = { id: string; d: string; t: 'in' | 'out' | 'tr'; amt: number; a: string; to?: string; c?: string; n?: string };

/** التطبيق بيبدأ نضيف: مفيش حسابات ولا حركات تجريبية. أبو بيضيف حساباته بنفسه. */
export const DEFAULT_ACCOUNTS: Account[] = [];
export const BUILTIN_ACCOUNT_IDS = ['cash', 'card', 'invest', 'ads-center', 'ads-lala', 'fawry'];

export type Budget = { id: string; cat: string; limit: number };
export type Planned = { id: string; title: string; amt: number; a: string; d: string; repeat?: string; done?: boolean };
export type Goal = { id: string; title: string; target: number; saved: number; d?: string };
export type Debt = { id: string; who: string; amt: number; dir: 'they' | 'me'; n?: string; done?: boolean };
export type Asset = { id: string; title: string; value: number; n?: string };
export type ListItem = { id: string; name: string; price?: number; bought?: boolean };
export type ShopList = { id: string; title: string; a: string; items: ListItem[] };
export type Warranty = { id: string; product: string; until: string; n?: string };
export type Loyalty = { id: string; store: string; number: string };
export type Rate = { id: string; code: string; name: string; rate: number };
export type Profile = { name: string; avatar: string };

const ACCOUNTS_KEY = 'w1.accounts';
const INDEX_KEY = 'w1.index';
const SEEDED_KEY = 'w1.seeded';
const EMPTY_ACCOUNTS: Account[] = [];
const EMPTY_MONTHS: string[] = [];
const EMPTY_TX: Tx[] = [];

const BUDGETS_KEY = 'w1.budgets';
const PLANNED_KEY = 'w1.planned';
const GOALS_KEY = 'w1.goals';
const DEBTS_KEY = 'w1.debts';
const ASSETS_KEY = 'w1.assets';
const LISTS_KEY = 'w1.lists';
const WARRANTY_KEY = 'w1.warranties';
const LOYALTY_KEY = 'w1.loyalty';
const RATES_KEY = 'w1.rates';
const ICONS_KEY = 'w1.icons';
const PROFILE_KEY = 'w1.profile';
const DEFAULT_PROFILE: Profile = { name: '', avatar: '' };
const EMPTY_LIST: never[] = [];
const EMPTY_ICONS: Record<string, string> = {};

export const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** ترتيب ثابت للحسابات: كاش، كارت، استثمارات، فوري، إعلانات المركز، إعلانات لالا، محفظة اتصالات، محفظة فودافون — وبعدهم أي حساب تاني. */
const ACCOUNT_ORDER = ['cash', 'card', 'invest', 'fawry', 'ads-center', 'ads-lala'];
export function accountRank(account: Account) {
    const id = String(account.id || '');
    const name = String(account.name || '');
    const byId = ACCOUNT_ORDER.indexOf(id);
    if (byId !== -1) return byId;
    if (name.indexOf('اتصالات') !== -1) return 6;
    if (name.indexOf('فودافون') !== -1) return 7;
    return 100;
}
export function sortAccounts(list: Account[]) {
    return (Array.isArray(list) ? list.slice() : []).sort((a, b) => accountRank(a) - accountRank(b));
}

export function monthOf(d: string) { return d.slice(0, 7); }

export function monthLabel(month: string) {
    const parts = month.split('-');
    const year = parts[0] || '';
    const index = Number(parts[1]) - 1;
    return `${AR_MONTHS[index] || ''} ${year}`.trim();
}

export function shiftMonth(month: string, delta: number) {
    const parts = month.split('-').map(Number);
    const date = new Date(parts[0], parts[1] - 1 + delta, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function todayISO() {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function yesterdayISO() {
    const now = new Date();
    now.setDate(now.getDate() - 1);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatMoney(value: number) {
    const safe = Number.isFinite(value) ? value : 0;
    return `${safe.toLocaleString('en-US', { maximumFractionDigits: 2 })} ج.م`;
}

export function formatDay(date: string) {
    const parts = date.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}` : date;
}

export function newId(prefix: string) {
    return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function isDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parts = value.split('-').map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.getFullYear() === parts[0] && date.getMonth() === parts[1] - 1 && date.getDate() === parts[2];
}

/** One stored slice per month, so a long history never hits the per-value size limit. */
export function MonthSlice({ month, list, onHydrate }: { month: string; list: Tx[] | undefined; onHydrate: (month: string, list: Tx[]) => void }) {
    const [stored, setStored, saved] = useLocalState<Tx[]>(`w1.tx.${month}`, EMPTY_TX);
    const loaded = useRef(false);

    useEffect(() => {
        if (!saved.ready || loaded.current) return;
        loaded.current = true;
        onHydrate(month, Array.isArray(stored) ? stored : []);
    }, [saved.ready, stored]);

    useEffect(() => {
        if (!loaded.current || !saved.ready || list === undefined) return;
        const current = JSON.stringify(Array.isArray(stored) ? stored : []);
        const wanted = JSON.stringify(list);
        if (current !== wanted) setStored(list);
    }, [list, saved.ready]);

    return null;
}

export function useWallet() {
    const [accounts, setAccounts, accountsSaved] = useLocalState<Account[]>(ACCOUNTS_KEY, EMPTY_ACCOUNTS);
    const [index, setIndex, indexSaved] = useLocalState<string[]>(INDEX_KEY, EMPTY_MONTHS);
    const [seeded, setSeeded, seededSaved] = useLocalState<boolean>(SEEDED_KEY, false);
    const [budgetsRaw, setBudgets, budgetsSaved] = useLocalState<Budget[]>(BUDGETS_KEY, EMPTY_LIST as Budget[]);
    const [plannedRaw, setPlanned, plannedSaved] = useLocalState<Planned[]>(PLANNED_KEY, EMPTY_LIST as Planned[]);
    const [goalsRaw, setGoals, goalsSaved] = useLocalState<Goal[]>(GOALS_KEY, EMPTY_LIST as Goal[]);
    const [debtsRaw, setDebts, debtsSaved] = useLocalState<Debt[]>(DEBTS_KEY, EMPTY_LIST as Debt[]);
    const [assetsRaw, setAssets, assetsSaved] = useLocalState<Asset[]>(ASSETS_KEY, EMPTY_LIST as Asset[]);
    const [listsRaw, setLists, listsSaved] = useLocalState<ShopList[]>(LISTS_KEY, EMPTY_LIST as ShopList[]);
    const [warrantiesRaw, setWarranties, warrantiesSaved] = useLocalState<Warranty[]>(WARRANTY_KEY, EMPTY_LIST as Warranty[]);
    const [loyaltyRaw, setLoyalty, loyaltySaved] = useLocalState<Loyalty[]>(LOYALTY_KEY, EMPTY_LIST as Loyalty[]);
    const [ratesRaw, setRates, ratesSaved] = useLocalState<Rate[]>(RATES_KEY, EMPTY_LIST as Rate[]);
    const [iconsRaw, setIcons, iconsSaved] = useLocalState<Record<string, string>>(ICONS_KEY, EMPTY_ICONS);
    const [profileRaw, setProfile, profileSaved] = useLocalState<Profile>(PROFILE_KEY, DEFAULT_PROFILE);
    const [byMonth, setByMonth] = useState<Record<string, Tx[]>>({});
    const [hydrated, setHydrated] = useState<string[]>([]);

    useEffect(() => {
        if (!seededSaved.ready || seeded) return;
        setSeeded(true);
        if (readSession()) return; // فيه حساب سحابي: منعملش seed، بنستنى الاسترجاع
        if (!Array.isArray(accounts) || accounts.length === 0) setAccounts(DEFAULT_ACCOUNTS);
    }, [seededSaved.ready, seeded, accounts]);

    const safeAccounts = Array.isArray(accounts) ? accounts : EMPTY_ACCOUNTS;
    const months = Array.isArray(index) ? index : EMPTY_MONTHS;

    /* إصلاح ذاتي: لو الفهرس (w1.index) ضاع أو اتمسح، بنلاقي شرائح الحركات اللي لسه متخزنة
       ونرجّعها للفهرس. إضافة بس — مفيش أي حذف أو تعديل لأي حركة. */
    const healed = useRef(false);
    useEffect(() => {
        if (!indexSaved.ready || healed.current) return;
        healed.current = true;
        try {
            const found: string[] = [];
            const store = window.localStorage;
            for (let i = 0; i < store.length; i += 1) {
                const key = store.key(i) || '';
                if (key.indexOf('w1.tx.') !== 0) continue;
                const month = key.slice(6);
                if (!/^\d{4}-\d{2}$/.test(month)) continue;
                const raw = store.getItem(key) || '[]';
                try {
                    const list = JSON.parse(raw);
                    if (Array.isArray(list) && list.length > 0) found.push(month);
                } catch (error) { /* ignore */ }
            }
            if (!found.length) return;
            setIndex((prev) => {
                const list = Array.isArray(prev) ? prev : [];
                const missing = found.filter((month) => list.indexOf(month) === -1);
                return missing.length ? list.concat(missing).sort() : list;
            });
        } catch (error) { /* ignore */ }
    }, [indexSaved.ready]);
    const ready = accountsSaved.ready && indexSaved.ready && seededSaved.ready && budgetsSaved.ready && plannedSaved.ready && goalsSaved.ready && debtsSaved.ready && assetsSaved.ready && listsSaved.ready && warrantiesSaved.ready && loyaltySaved.ready && ratesSaved.ready && iconsSaved.ready && profileSaved.ready && months.every((month) => hydrated.indexOf(month) !== -1);

    /* استرجاع الحسابات: لو حساب كان موجود في أي نسخة احتياطية تلقائية واختفى من القائمة،
       بيرجع تاني بنفس الاسم والرصيد. إضافة بس — مفيش أي حذف. */
    const restoredAccounts = useRef(false);
    useEffect(() => {
        if (!accountsSaved.ready || restoredAccounts.current) return;
        restoredAccounts.current = true;
        try {
            const store = window.localStorage;
            const current = Array.isArray(accounts) ? accounts : [];
            const have: Record<string, boolean> = {};
            current.forEach((account) => { if (account && account.id) have[account.id] = true; });
            const found: Account[] = [];
            ['w1.autoBackup', 'w1.autoBackup.migrate'].forEach((key) => {
                const raw = store.getItem(key);
                if (!raw) return;
                try {
                    const snap = JSON.parse(raw);
                    const list = snap && snap.payload && Array.isArray(snap.payload.accounts) ? snap.payload.accounts : [];
                    list.forEach((account: any) => {
                        if (!account || !account.id || !account.name) return;
                        if (have[account.id]) return;
                        have[account.id] = true;
                        found.push({ id: account.id, name: account.name, opening: Number(account.opening) || 0, color: account.color });
                    });
                } catch (error) { /* ignore */ }
            });
            if (found.length) setAccounts(current.concat(found));
        } catch (error) { /* ignore */ }
    }, [accountsSaved.ready]);

    const hydrateMonth = (month: string, list: Tx[]) => {
        setByMonth((prev) => (prev[month] ? prev : { ...prev, [month]: list }));
        setHydrated((prev) => (prev.indexOf(month) === -1 ? prev.concat(month) : prev));
    };

    /* الحسابات المالية بتتحسب مرة واحدة وتتخزن، مش في كل رسمة للشاشة */
    const allTx = useMemo<Tx[]>(() => {
        const list: Tx[] = [];
        Object.keys(byMonth).forEach((month) => byMonth[month].forEach((tx) => list.push(tx)));
        list.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
        return list;
    }, [byMonth]);

    const balances = useMemo<Record<string, number>>(() => {
        const map: Record<string, number> = {};
        safeAccounts.forEach((account) => { map[account.id] = Number(account.opening) || 0; });
        allTx.forEach((tx) => {
            const amount = Number(tx.amt) || 0;
            if (tx.t === 'in') map[tx.a] = (map[tx.a] || 0) + amount;
            else if (tx.t === 'out') map[tx.a] = (map[tx.a] || 0) - amount;
            else {
                map[tx.a] = (map[tx.a] || 0) - amount;
                if (tx.to) map[tx.to] = (map[tx.to] || 0) + amount;
            }
        });
        return map;
    }, [allTx, safeAccounts]);

    const total = useMemo(() => safeAccounts.reduce((sum, account) => sum + (balances[account.id] || 0), 0), [safeAccounts, balances]);

    const addTx = (tx: Tx) => {
        const month = monthOf(tx.d);
        setByMonth((prev) => ({ ...prev, [month]: (prev[month] || []).concat([tx]) }));
        if (months.indexOf(month) === -1) setIndex(months.concat([month]).sort());
    };

    /* تعديل حركة: بنشيلها من شهرها القديم ونحطها في شهر تاريخها الجديد */
    const updateTx = (tx: Tx) => {
        const month = monthOf(tx.d);
        setByMonth((prev) => {
            const next: Record<string, Tx[]> = {};
            Object.keys(prev).forEach((key) => {
                const list = prev[key].filter((item) => item.id !== tx.id);
                if (list.length > 0 || key !== month) next[key] = list;
            });
            next[month] = (next[month] || []).concat([tx]);
            return next;
        });
        if (months.indexOf(month) === -1) setIndex(months.concat([month]).sort());
    };

    const deleteTx = (id: string) => {
        setByMonth((prev) => {
            const next: Record<string, Tx[]> = {};
            Object.keys(prev).forEach((month) => { next[month] = prev[month].filter((tx) => tx.id !== id); });
            return next;
        });
    };

    /* تعديل الرصيد بإيد المستخدم: بيعدّل أساس الحساب نفسه (الرصيد اللي بدأ بيه)،
       فمفيش حركة جديدة، ومفيش أي دخل أو مصروف بيتحسب، والحركات القديمة تفضل زي ما هي.
       أي حركة تتحط بعد كده بتغيّر الرصيد بمقدارها عادي. */
    const setBalance = (accountId: string, target: number) => {
        const wanted = Math.round((Number(target) || 0) * 100) / 100;
        const delta = Math.round((wanted - (balances[accountId] || 0)) * 100) / 100;
        if (!delta) return;
        setAccounts((prev) => prev.map((account) => (account.id === accountId
            ? { ...account, opening: Math.round(((Number(account.opening) || 0) + delta) * 100) / 100 }
            : account)));
    };

    const profile: Profile = {
        name: String((profileRaw && (profileRaw as any).name) || DEFAULT_PROFILE.name),
        avatar: String((profileRaw && (profileRaw as any).avatar) || ''),
    };

    const exportData = () => ({
        app: 'mahfaza',
        version: 2,
        accounts: safeAccounts,
        tx: byMonth,
        extra: {
            budgets: Array.isArray(budgetsRaw) ? budgetsRaw : [],
            planned: Array.isArray(plannedRaw) ? plannedRaw : [],
            goals: Array.isArray(goalsRaw) ? goalsRaw : [],
            debts: Array.isArray(debtsRaw) ? debtsRaw : [],
            assets: Array.isArray(assetsRaw) ? assetsRaw : [],
            lists: Array.isArray(listsRaw) ? listsRaw : [],
            warranties: Array.isArray(warrantiesRaw) ? warrantiesRaw : [],
            loyalty: Array.isArray(loyaltyRaw) ? loyaltyRaw : [],
            rates: Array.isArray(ratesRaw) ? ratesRaw : [],
            icons: iconsRaw && typeof iconsRaw === 'object' ? iconsRaw : {},
            profile: profile,
        },
    });

    const restoreData = (data: { accounts: Account[]; tx: Record<string, Tx[]>; extra?: any }) => {
        /* أي حاجة بتيجي من بره (سحابة أو نسخة احتياطية) بتتفلتر من البيانات التجريبية
           (المعرّفات اللي بتبدأ بـ demo-) قبل ما تدخل التطبيق. الحسابات زي ما هي. */
        const isDemo = (item: any) => !!item && String(item.id == null ? '' : item.id).indexOf('demo-') === 0;
        const clean = (list: any) => (Array.isArray(list) ? list.filter((item) => !isDemo(item)) : []);
        const incoming = data && data.tx && typeof data.tx === 'object' ? data.tx : {};
        const tx: Record<string, Tx[]> = {};
        Object.keys(incoming).forEach((month) => {
            const list = clean(incoming[month]);
            if (list.length) tx[month] = list;
        });
        setAccounts(data.accounts);
        setByMonth(tx);
        /* مستند فاضي مش معناه إن الشهور اللي متخزنة على الجهاز تتمسح من الفهرس */
        setIndex((prev) => {
            const wanted = Object.keys(tx);
            if (wanted.length) return wanted.sort();
            const kept = (Array.isArray(prev) ? prev : []).filter((month) => {
                try {
                    const raw = window.localStorage.getItem('w1.tx.' + month);
                    const list = raw ? JSON.parse(raw) : [];
                    return Array.isArray(list) && list.length > 0;
                } catch (error) { return true; }
            });
            return kept;
        });
        const extra = data.extra;
        if (extra && typeof extra === 'object') {
            if (Array.isArray(extra.budgets)) setBudgets(clean(extra.budgets));
            if (Array.isArray(extra.planned)) setPlanned(clean(extra.planned));
            if (Array.isArray(extra.goals)) setGoals(clean(extra.goals));
            if (Array.isArray(extra.debts)) setDebts(clean(extra.debts));
            if (Array.isArray(extra.assets)) setAssets(clean(extra.assets));
            if (Array.isArray(extra.lists)) setLists(clean(extra.lists));
            if (Array.isArray(extra.warranties)) setWarranties(clean(extra.warranties));
            if (Array.isArray(extra.loyalty)) setLoyalty(clean(extra.loyalty));
            if (Array.isArray(extra.rates)) setRates(clean(extra.rates));
            if (extra.icons && typeof extra.icons === 'object') setIcons(extra.icons);
            if (extra.profile && typeof extra.profile === 'object') {
                setProfile({ name: String(extra.profile.name || ''), avatar: String(extra.profile.avatar || '') });
            }
        }
    };

    /* استيراد حركات جاهزة (من تطبيق تاني مثلاً) على حساب واحد، من غير ما الرصيد الحالي يتغيّر:
       الحركات بتتضاف للسجل، ورصيد البداية بيتعدّل بالفرق فمجموع الحساب يفضل زي ما هو بالحرف. */
    const mergeImport = (data: { accountName?: string; tx?: Record<string, Tx[]> }) => {
        const list = data && data.tx && typeof data.tx === 'object' ? data.tx : {};
        const wanted = String((data && data.accountName) || '').trim();
        const account = safeAccounts.filter((item) => wanted && String(item.name).trim() === wanted)[0] || safeAccounts[0];
        if (!account) return { added: 0, account: '' };
        const seen: Record<string, boolean> = {};
        allTx.forEach((tx) => { if (tx && tx.id) seen[String(tx.id)] = true; });
        const incoming: Record<string, Tx[]> = {};
        let added = 0;
        let net = 0;
        Object.keys(list).forEach((month) => {
            const rows = (Array.isArray(list[month]) ? list[month] : []).filter((tx: any) => {
                if (!tx || !tx.id || seen[String(tx.id)]) return false;
                const amount = Number(tx.amt) || 0;
                if (!(amount > 0) || !tx.d || (tx.t !== 'in' && tx.t !== 'out')) return false;
                seen[String(tx.id)] = true;
                return true;
            });
            if (!rows.length) return;
            incoming[month] = rows.map((tx: any) => ({ ...tx, a: account.id, amt: Number(tx.amt) }));
            added += rows.length;
            rows.forEach((tx: any) => { net += tx.t === 'in' ? Number(tx.amt) : -Number(tx.amt); });
        });
        if (!added) return { added: 0, account: account.name };
        setByMonth((prev) => {
            const next: Record<string, Tx[]> = { ...prev };
            Object.keys(incoming).forEach((month) => { next[month] = (next[month] || []).concat(incoming[month]); });
            return next;
        });
        const touched = Object.keys(incoming);
        setIndex((prev) => Array.from(new Set(prev.concat(touched))).sort());
        if (net) {
            setAccounts((prev) => prev.map((item) => (item.id === account.id
                ? { ...item, opening: Math.round(((Number(item.opening) || 0) - net) * 100) / 100 }
                : item)));
        }
        return { added, account: account.name };
    };

    return {
        ready,
        accounts: sortAccounts(safeAccounts),
        months,
        byMonth,
        hydrateMonth,
        allTx,
        balances,
        total,
        addTx,
        updateTx,
        deleteTx,
        setAccounts,
        setBalance,
        mergeImport,
        budgets: Array.isArray(budgetsRaw) ? budgetsRaw : [],
        setBudgets,
        planned: Array.isArray(plannedRaw) ? plannedRaw : [],
        setPlanned,
        goals: Array.isArray(goalsRaw) ? goalsRaw : [],
        setGoals,
        debts: Array.isArray(debtsRaw) ? debtsRaw : [],
        setDebts,
        assets: Array.isArray(assetsRaw) ? assetsRaw : [],
        setAssets,
        lists: Array.isArray(listsRaw) ? listsRaw : [],
        setLists,
        warranties: Array.isArray(warrantiesRaw) ? warrantiesRaw : [],
        setWarranties,
        loyalty: Array.isArray(loyaltyRaw) ? loyaltyRaw : [],
        setLoyalty,
        rates: Array.isArray(ratesRaw) ? ratesRaw : [],
        setRates,
        icons: iconsRaw && typeof iconsRaw === 'object' ? iconsRaw : EMPTY_ICONS,
        setIcons,
        exportData,
        restoreData,
        profile,
        setProfile,
        message: accountsSaved.message || indexSaved.message || seededSaved.message || '',
    };
}
