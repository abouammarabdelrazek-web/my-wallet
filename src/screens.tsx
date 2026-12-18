import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Filter, Plus, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { useSync } from './useSync';
import { syncConfigured } from './sync';
import { DEFAULT_ACCOUNTS, Tx, formatMoney, monthLabel, newId, shiftMonth, todayISO } from './store';
import {
    AccountChips, Amount, Bar, Btn, Card, Chips, DateField, Donut, Empty, Field, Icon, LineChart,
    ScreenHead, SectionHead, TxList, accountColor, accountIcon, accountName, catStyle, cleanAmount,
    dayLabel, formatDateAr, money, useToast, Toast, EXPENSE_CAT_NAMES,
} from './lib';

const EXPENSE_CATS = EXPENSE_CAT_NAMES;
const INCOME_CATS = ['راتب', 'إعلانات', 'شغل حر', 'استثمار', 'هدية', 'تانية'];

type W = any;
const back = (to = '/') => { window.location.hash = to; };

function periodTx(wallet: W, month: string) {
    return wallet.allTx.filter((tx: Tx) => tx.d.slice(0, 7) === month);
}

function sumOf(list: Tx[], kind: string) {
    return list.filter((tx) => tx.t === kind).reduce((sum, tx) => sum + (Number(tx.amt) || 0), 0);
}

function monthStepper(month: string, setMonth: (value: string) => void) {
    return <div className="w-seg">
        <button type="button" className="w-seg-item" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={16} /></button>
        <button type="button" className="w-seg-item is-on" style={{ pointerEvents: 'none' }}>{monthLabel(month)}</button>
        <button type="button" className="w-seg-item" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={16} /></button>
    </div>;
}

/* ------------------------------------------------------------------ records */
export function Records({ wallet }: { wallet: W }) {
    const [query, setQuery] = useState('');
    const [showSearch, setShowSearch] = useState(false);
    const [kind, setKind] = useState('all');
    const [month, setMonth] = useState('');
    const [account, setAccount] = useState('all');
    const [category, setCategory] = useState('all');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [advanced, setAdvanced] = useState(false);
    const [sel, setSel] = useState('');
    const [limit, setLimit] = useState(60);

    const categories = Array.from(new Set(wallet.allTx.filter((tx: Tx) => tx.t === 'out' && tx.c).map((tx: Tx) => String(tx.c))));
    const needle = query.trim().toLowerCase();
    const list = wallet.allTx.filter((tx: Tx) => {
        if (month && tx.d.slice(0, 7) !== month) return false;
        if (kind !== 'all' && tx.t !== kind) return false;
        if (account !== 'all' && tx.a !== account && tx.to !== account) return false;
        if (category !== 'all' && (tx.c || 'تانية') !== category) return false;
        if (from && tx.d < from) return false;
        if (to && tx.d > to) return false;
        if (needle) {
            const hay = [tx.n || '', tx.c || '', accountName(wallet, tx.a), tx.t === 'tr' ? accountName(wallet, tx.to) : '', String(tx.amt)]
                .join(' ').toLowerCase();
            if (hay.indexOf(needle) === -1) return false;
        }
        return true;
    });

    useEffect(() => { setLimit(60); }, [month, kind, account, category, from, to, query]);

    const income = sumOf(list, 'in');
    const expense = sumOf(list, 'out');
    const transfer = sumOf(list, 'tr');
    const selTx: Tx | null = sel ? (list.filter((tx: Tx) => tx.id === sel)[0] || null) : null;

    const shown = list.slice(0, limit);
    const days: { day: string; items: Tx[] }[] = [];
    shown.forEach((tx: Tx) => {
        const last = days[days.length - 1];
        if (last && last.day === tx.d) last.items.push(tx);
        else days.push({ day: tx.d, items: [tx] });
    });

    return <>
        <ScreenHead title="الحركات المالية" onBack={() => back()}
            right={<>
                <button type="button" className="w-ico-btn" aria-label="فلتر" onClick={() => setAdvanced((v) => !v)}><Filter size={17} /></button>
                <button type="button" className="w-ico-btn" aria-label="بحث" onClick={() => setShowSearch((v) => !v)}><Search size={17} /></button>
            </>} />

        <div className="w-tiles" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <div className="w-tile" style={{ '--tile-color': '#22e07a', '--tile-glow': 'rgba(34,224,122,.14)' } as React.CSSProperties}>
                <span className="w-tile-ico"><Icon name="trend" size={21} /></span>
                <span className="w-tile-name">الإيرادات</span>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fff' }}>{money(income)}</span>
            </div>
            <div className="w-tile" style={{ '--tile-color': '#ff6b81', '--tile-glow': 'rgba(255,107,129,.14)' } as React.CSSProperties}>
                <span className="w-tile-ico"><Icon name="trend" size={21} /></span>
                <span className="w-tile-name">المصروفات</span>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fff' }}>{money(expense)}</span>
            </div>
            <div className="w-tile" style={{ '--tile-color': '#a78bfa', '--tile-glow': 'rgba(167,139,250,.14)' } as React.CSSProperties}>
                <span className="w-tile-ico"><Icon name="exchange" size={21} /></span>
                <span className="w-tile-name">التحويلات</span>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fff' }}>{money(transfer)}</span>
            </div>
            <div className="w-tile" style={{ '--tile-color': '#38bdf8', '--tile-glow': 'rgba(56,189,248,.14)' } as React.CSSProperties}>
                <span className="w-tile-ico"><Icon name="coin" size={21} /></span>
                <span className="w-tile-name">الرصيد</span>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fff' }}>{money(wallet.total)}</span>
            </div>
        </div>

        {showSearch ? <div className="w-search-box">
            <Search size={18} />
            <input autoFocus placeholder="دوّر في الحركات…" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div> : null}

        <div className="w-seg">
            {[{ v: 'all', l: 'الكل' }, { v: 'out', l: 'مصروف' }, { v: 'in', l: 'إيراد' }, { v: 'tr', l: 'تحويل' }].map((item) => (
                <button key={item.v} type="button" className={`w-seg-item${kind === item.v ? ' is-on' : ''}`} onClick={() => setKind(item.v)}>{item.l}</button>
            ))}
        </div>

        {month ? monthStepper(month, setMonth) : <button type="button" className="w-btn is-ghost is-small" style={{ alignSelf: 'flex-start' }} onClick={() => setMonth(todayISO().slice(0, 7))}>
            <Icon name="calendar" size={15} /> كل الشهور
        </button>}

        {advanced ? <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <SectionHead title="فلتر متقدم" action={<button type="button" className="w-more-link" onClick={() => {
                    setAccount('all'); setCategory('all'); setFrom(''); setTo(''); setMonth(''); setQuery('');
                }}>امسح</button>} />
                <span className="w-field-label">الحساب</span>
                <div className="w-chip-wrap">
                    <button type="button" className={`w-chip${account === 'all' ? ' is-on' : ''}`} onClick={() => setAccount('all')}>كل الحسابات</button>
                    {wallet.accounts.map((item: any) => <button key={item.id} type="button"
                        className={`w-chip${account === item.id ? ' is-on' : ''}`}
                        style={{ '--acc': accountColor(item) } as React.CSSProperties}
                        onClick={() => setAccount(item.id)}>{item.name}</button>)}
                </div>
                {categories.length > 0 ? <>
                    <span className="w-field-label">الفئة</span>
                    <div className="w-chip-wrap">
                        <button type="button" className={`w-chip${category === 'all' ? ' is-on' : ''}`} onClick={() => setCategory('all')}>كل الفئات</button>
                        {categories.map((name) => <button key={name} type="button"
                            className={`w-chip${category === name ? ' is-on' : ''}`}
                            style={{ '--acc': catStyle(name).color } as React.CSSProperties}
                            onClick={() => setCategory(name)}>{name}</button>)}
                    </div>
                </> : null}
                <DateField label="من تاريخ" value={from} onChange={setFrom} />
                <DateField label="لحد تاريخ" value={to} onChange={setTo} />
            </div>
        </Card> : null}

        <Card style={{ padding: '4px 12px 8px' }}>
            {list.length === 0
                ? <Empty icon="receipt" title="مفيش حركات مطابقة" note="جرّب تشيل فلتر أو تدور بكلمة تانية." />
                : days.map((group) => <div key={group.day}>
                    <div className="w-day-label"><span>{dayLabel(group.day)}</span><span>{formatMoney(group.items.reduce((s, t) => s + (Number(t.amt) || 0), 0))}</span></div>
                    <TxList wallet={wallet} txs={group.items} onOpen={setSel} />
                </div>)}
        </Card>

        {list.length > shown.length ? <Btn variant="ghost" onClick={() => setLimit((value) => value + 60)}>
            عرض المزيد (فاضل {list.length - shown.length})
        </Btn> : null}

        <Btn onClick={() => back('/add')}><Plus size={19} /> إضافة حركة جديدة</Btn>

        {selTx ? createPortal(<div className="w-sheet-layer" dir="rtl" lang="ar" onClick={() => setSel('')}>
            <div className="w-sheet" onClick={(event) => event.stopPropagation()}>
                <div className="w-sheet-grab" />
                <SectionHead title="تفاصيل الحركة" />
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 2px' }}>
                    <span className="w-tx-ico" style={{ '--cat': (selTx.t === 'tr' ? '#a78bfa' : catStyle(selTx.c).color) } as React.CSSProperties}>
                        <Icon name={selTx.t === 'tr' ? 'exchange' : catStyle(selTx.c).icon} size={18} />
                    </span>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <b style={{ fontSize: 14 }}>{selTx.t === 'tr' ? 'تحويل' : (selTx.c || (selTx.t === 'in' ? 'دخل' : 'مصروف'))}</b>
                        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{formatDateAr(selTx.d)}</span>
                    </span>
                    <span style={{ marginInlineStart: 'auto' }} className={`w-tx-amt ${selTx.t === 'in' ? 'is-in' : selTx.t === 'tr' ? 'is-tr' : 'is-out'}`}>
                        <Amount value={selTx.amt} sign={selTx.t === 'in' ? '+' : selTx.t === 'out' ? '−' : ''} />
                    </span>
                </div>
                <dl style={{ margin: 0 }}>
                    <div className="w-kv"><dt>الحساب</dt><dd>{accountName(wallet, selTx.a)}</dd></div>
                    {selTx.t === 'tr' ? <div className="w-kv"><dt>إلى حساب</dt><dd>{accountName(wallet, selTx.to)}</dd></div> : null}
                    {selTx.n ? <div className="w-kv"><dt>ملاحظة</dt><dd>{selTx.n}</dd></div> : null}
                    <div className="w-kv"><dt>النوع</dt><dd>{selTx.t === 'in' ? 'دخل' : selTx.t === 'tr' ? 'تحويل' : 'مصروف'}</dd></div>
                </dl>
                <Btn variant="ghost" onClick={() => { wallet.deleteTx(selTx.id); setSel(''); }}>حذف الحركة</Btn>
            </div>
        </div>, document.body) : null}
    </>;
}

/* ------------------------------------------------------------------ expenses */
export function Expenses({ wallet }: { wallet: W }) {
    const [month, setMonth] = useState(todayISO().slice(0, 7));
    const [tab, setTab] = useState('cats');
    const list = periodTx(wallet, month);
    const expense = sumOf(list, 'out');
    const income = sumOf(list, 'in');
    const budgetTotal = wallet.budgets.reduce((sum: number, item: any) => sum + (Number(item.limit) || 0), 0);
    const byCat: Record<string, number> = {};
    list.forEach((tx: Tx) => { if (tx.t === 'out') { const key = tx.c || 'تانية'; byCat[key] = (byCat[key] || 0) + (Number(tx.amt) || 0); } });
    const cats = Object.keys(byCat).map((key) => ({ key, value: byCat[key] })).sort((a, b) => b.value - a.value);
    const days = Number(todayISO().slice(8, 10)) || 1;
    const pct = budgetTotal > 0 ? Math.round((expense / budgetTotal) * 100) : 0;

    return <>
        <ScreenHead title="المصروفات" icon="cart" onBack={() => back()} />
        {monthStepper(month, setMonth)}

        <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Donut size={116} center={`${budgetTotal > 0 ? pct : 0}%`} label="من الميزانية"
                    segments={[
                        { value: expense, color: '#ff6b81' },
                        { value: Math.max(budgetTotal - expense, budgetTotal > 0 ? 0 : 1), color: '#22e07a' },
                    ]} />
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>إجمالي المصروفات</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}><Amount value={expense} /></div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-2)', marginTop: 4 }}>
                        الميزانية الشهرية: {budgetTotal > 0 ? formatMoney(budgetTotal) : 'لسه محددة'}
                    </div>
                </div>
            </div>
        </Card>

        <div className="w-tiles" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <div className="w-tile"><span className="w-tile-ico" style={{ color: '#22e07a' }}><Icon name="wallet" size={20} /></span><span className="w-tile-name">المتبقي</span><span style={{ fontSize: 10.5, fontWeight: 800 }}>{money(Math.max(budgetTotal - expense, 0))}</span></div>
            <div className="w-tile"><span className="w-tile-ico" style={{ color: '#a78bfa' }}><Icon name="receipt" size={20} /></span><span className="w-tile-name">عدد العمليات</span><span style={{ fontSize: 10.5, fontWeight: 800 }}>{list.filter((t: Tx) => t.t === 'out').length}</span></div>
            <div className="w-tile"><span className="w-tile-ico" style={{ color: '#38bdf8' }}><Icon name="trend" size={20} /></span><span className="w-tile-name">متوسط يومي</span><span style={{ fontSize: 10.5, fontWeight: 800 }}>{money(Math.round(expense / days))}</span></div>
            <div className="w-tile"><span className="w-tile-ico" style={{ color: '#f5b83d' }}><Icon name="target" size={20} /></span><span className="w-tile-name">الحد الشهري</span><span style={{ fontSize: 10.5, fontWeight: 800 }}>{money(budgetTotal)}</span></div>
        </div>

        <Chips options={[{ value: 'cats', label: 'تفاصيل الفئات' }, { value: 'chart', label: 'الرسم البياني' }, { value: 'last', label: 'آخر الحركات' }]} value={tab} onChange={setTab} />

        {tab === 'cats' ? <Card>
            {cats.length === 0 ? <Empty icon="pie" title="مفيش مصاريف الشهر ده" />
                : <div className="w-bars">
                    {cats.map((row) => {
                        const look = catStyle(row.key);
                        const share = expense > 0 ? Math.round((row.value / expense) * 100) : 0;
                        return <div className="w-bar-row" key={row.key} style={{ '--cat': look.color } as React.CSSProperties}>
                            <div className="w-bar-head">
                                <span className="w-bar-name"><span className="w-cat"><Icon name={look.icon} size={14} /></span>{row.key}</span>
                                <span className="w-bar-value">{formatMoney(row.value)} · {share}%</span>
                            </div>
                            <Bar share={share} color={look.color} />
                        </div>;
                    })}
                </div>}
        </Card> : null}

        {tab === 'chart' ? <Card>
            <SectionHead title={`توزيع المصاريف ${monthLabel(month)}`} />
            <div style={{ marginTop: 8 }}>
                <LineChart labels={cats.map((c) => c.key)} values={cats.map((c) => c.value)} color="#ff6b81" height={180} />
            </div>
        </Card> : null}

        {tab === 'last' ? <Card style={{ padding: '4px 12px 8px' }}>
            {list.filter((t: Tx) => t.t === 'out').length === 0 ? <Empty icon="receipt" title="مفيش حركات" />
                : <TxList wallet={wallet} txs={list.filter((t: Tx) => t.t === 'out').slice(0, 25)} />}
        </Card> : null}

        <Btn onClick={() => back('/add')}><Plus size={19} /> إضافة مصروف جديد</Btn>
    </>;
}

/* ------------------------------------------------------------------ income */
export function Income({ wallet }: { wallet: W }) {
    const [month, setMonth] = useState(todayISO().slice(0, 7));
    const list = periodTx(wallet, month);
    const income = sumOf(list, 'in');
    const incomeTx = list.filter((tx: Tx) => tx.t === 'in');
    const days = Number(todayISO().slice(8, 10)) || 1;
    const top = incomeTx.slice().sort((a: Tx, b: Tx) => (Number(b.amt) || 0) - (Number(a.amt) || 0))[0];
    const byDay: Record<string, number> = {};
    incomeTx.forEach((tx: Tx) => { byDay[tx.d] = (byDay[tx.d] || 0) + (Number(tx.amt) || 0); });
    const labels = Object.keys(byDay).sort().map((d) => d.slice(8));
    const values = Object.keys(byDay).sort().map((d) => byDay[d]);

    return <>
        <ScreenHead title="الإيرادات" icon="trend" onBack={() => back()} />
        {monthStepper(month, setMonth)}
        <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>إجمالي الإيرادات</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#7ff0b3' }}><Amount value={income} /></div>
                </div>
                <span style={{ width: 52, height: 52, borderRadius: 18, display: 'grid', placeItems: 'center', background: 'rgba(34,224,122,.12)', border: '1px solid rgba(34,224,122,.32)', color: 'var(--green)' }}>
                    <TrendingUp size={24} />
                </span>
            </div>
        </Card>
        <div className="w-stat-row">
            <div className="w-stat" style={{ '--tone': '#22e07a' } as React.CSSProperties}>
                <span className="w-stat-ico"><Icon name="trend" size={17} /></span>
                <span className="w-stat-label">أعلى إيراد</span>
                <span className="w-stat-value">{money(top ? Number(top.amt) : 0)}</span>
            </div>
            <div className="w-stat" style={{ '--tone': '#f5b83d' } as React.CSSProperties}>
                <span className="w-stat-ico"><Icon name="receipt" size={17} /></span>
                <span className="w-stat-label">عدد الإيرادات</span>
                <span className="w-stat-value">{incomeTx.length}</span>
            </div>
            <div className="w-stat" style={{ '--tone': '#a78bfa' } as React.CSSProperties}>
                <span className="w-stat-ico"><Icon name="chart" size={17} /></span>
                <span className="w-stat-label">متوسط يومي</span>
                <span className="w-stat-value">{money(Math.round(income / days))}</span>
            </div>
        </div>
        <Card>
            <SectionHead title={`توزيع الإيرادات ${monthLabel(month)}`} />
            <div style={{ marginTop: 6 }}>
                {values.length > 0 ? <LineChart labels={labels} values={values} color="#22e07a" height={170} />
                    : <Empty icon="trend" title="مفيش إيرادات الشهر ده" />}
            </div>
        </Card>
        <div>
            <SectionHead title="تفاصيل الإيرادات" />
            <Card style={{ marginTop: 8, padding: '4px 12px 8px' }}>
                {incomeTx.length === 0 ? <Empty icon="receipt" title="مفيش إيرادات" />
                    : <TxList wallet={wallet} txs={incomeTx} />}
            </Card>
        </div>
        <Btn onClick={() => back('/add')}><Plus size={19} /> إضافة إيراد جديد</Btn>
    </>;
}

/* ------------------------------------------------------------------ reports */
export function Stats({ wallet }: { wallet: W }) {
    const [mode, setMode] = useState('month');
    const [month, setMonth] = useState(todayISO().slice(0, 7));
    const [year, setYear] = useState(todayISO().slice(0, 4));
    const isYear = mode === 'year';
    const label = isYear ? year : monthLabel(month);
    const inPeriod = (tx: Tx) => (isYear ? tx.d.slice(0, 4) === year : tx.d.slice(0, 7) === month);
    const list = wallet.allTx.filter(inPeriod);
    const income = sumOf(list, 'in');
    const expense = sumOf(list, 'out');
    const left = income - expense;
    const byCat: Record<string, number> = {};
    const byAcc: Record<string, number> = {};
    list.forEach((tx: Tx) => {
        if (tx.t !== 'out') return;
        const key = tx.c || 'تانية';
        byCat[key] = (byCat[key] || 0) + (Number(tx.amt) || 0);
        byAcc[tx.a] = (byAcc[tx.a] || 0) + (Number(tx.amt) || 0);
    });
    const cats = Object.keys(byCat).map((key) => ({ key, value: byCat[key] })).sort((a, b) => b.value - a.value);
    const accs = wallet.accounts.map((account: any) => ({ account, value: byAcc[account.id] || 0 }))
        .filter((row: any) => row.value > 0).sort((a: any, b: any) => b.value - a.value);
    const top = list.filter((tx: Tx) => tx.t === 'out').sort((a: Tx, b: Tx) => (Number(b.amt) || 0) - (Number(a.amt) || 0)).slice(0, 5);

    const byMonth: Record<string, { income: number; expense: number }> = {};
    wallet.allTx.forEach((tx: Tx) => {
        const key = tx.d.slice(0, 7);
        if (!byMonth[key]) byMonth[key] = { income: 0, expense: 0 };
        if (tx.t === 'in') byMonth[key].income += Number(tx.amt) || 0;
        if (tx.t === 'out') byMonth[key].expense += Number(tx.amt) || 0;
    });
    const months = Object.keys(byMonth).sort().slice(-6);

    return <>
        <ScreenHead title="التقارير الشهرية" icon="chart" onBack={() => back()} />
        <Chips options={[{ value: 'month', label: 'شهر' }, { value: 'year', label: 'سنة' }]} value={mode} onChange={setMode} />
        {isYear
            ? <div className="w-seg">
                <button type="button" className="w-seg-item" onClick={() => setYear(String(Number(year) + 1))}><ChevronRight size={16} /></button>
                <button type="button" className="w-seg-item is-on" style={{ pointerEvents: 'none' }}>{year}</button>
                <button type="button" className="w-seg-item" onClick={() => setYear(String(Number(year) - 1))}><ChevronLeft size={16} /></button>
            </div>
            : monthStepper(month, setMonth)}

        <Card>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>صرفت في {label}</div>
            <div style={{ fontSize: 27, fontWeight: 800 }}><Amount value={expense} /></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <div style={{ flex: 1, padding: '8px 10px', borderRadius: 12, background: 'rgba(34,224,122,.1)', border: '1px solid rgba(34,224,122,.24)' }}>
                    <div style={{ fontSize: 9.5, color: '#9fe8c2', fontWeight: 700 }}>الدخل</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{money(income)}</div>
                </div>
                <div style={{ flex: 1, padding: '8px 10px', borderRadius: 12, background: 'rgba(255,107,129,.1)', border: '1px solid rgba(255,107,129,.24)' }}>
                    <div style={{ fontSize: 9.5, color: '#ffb8c4', fontWeight: 700 }}>الفاضل</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{money(left)}</div>
                </div>
                <div style={{ flex: 1, padding: '8px 10px', borderRadius: 12, background: 'rgba(56,189,248,.1)', border: '1px solid rgba(56,189,248,.24)' }}>
                    <div style={{ fontSize: 9.5, color: '#a9e4ff', fontWeight: 700 }}>الحركات</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{list.length}</div>
                </div>
            </div>
        </Card>

        <Card>
            <SectionHead title="آخر ٦ شهور" />
            <div style={{ marginTop: 6 }}>
                {months.length > 0
                    ? <LineChart labels={months.map((m) => monthLabel(m))} values={months.map((m) => byMonth[m].expense)} color="#38bdf8" height={170} />
                    : <Empty icon="chart" title="مفيش بيانات كفاية" />}
            </div>
        </Card>

        <Card>
            <SectionHead title="المصاريف على إيه" />
            <div className="w-bars" style={{ marginTop: 10 }}>
                {cats.length === 0 ? <Empty icon="pie" title="مفيش مصاريف في الفترة دي" /> : cats.map((row) => {
                    const look = catStyle(row.key);
                    const share = expense > 0 ? Math.round((row.value / expense) * 100) : 0;
                    return <div className="w-bar-row" key={row.key} style={{ '--cat': look.color } as React.CSSProperties}>
                        <div className="w-bar-head">
                            <span className="w-bar-name"><span className="w-cat"><Icon name={look.icon} size={14} /></span>{row.key}</span>
                            <span className="w-bar-value">{formatMoney(row.value)} · {share}%</span>
                        </div>
                        <Bar share={share} color={look.color} />
                    </div>;
                })}
            </div>
        </Card>

        <Card>
            <SectionHead title="المصاريف من كل حساب" />
            <div className="w-bars" style={{ marginTop: 10 }}>
                {accs.length === 0 ? <Empty icon="wallet" title="مفيش مصاريف على الحسابات" /> : accs.map((row: any) => {
                    const share = expense > 0 ? Math.round((row.value / expense) * 100) : 0;
                    const color = accountColor(row.account);
                    return <div className="w-bar-row" key={row.account.id} style={{ '--cat': color } as React.CSSProperties}>
                        <div className="w-bar-head">
                            <span className="w-bar-name"><span className="w-cat"><Icon name={accountIcon(row.account, wallet.icons)} size={14} /></span>{row.account.name}</span>
                            <span className="w-bar-value">{formatMoney(row.value)} · {share}%</span>
                        </div>
                        <Bar share={share} color={color} />
                    </div>;
                })}
            </div>
        </Card>

        {top.length > 0 ? <Card>
            <SectionHead title="أكبر ٥ مصاريف" />
            <div style={{ marginTop: 6 }}>
                {top.map((tx: Tx) => <div className="w-list-line" key={tx.id}>
                    <span className="t">{tx.c || 'مصروف'}</span>
                    <span className="s">{dayLabel(tx.d)}</span>
                    <span style={{ fontWeight: 800, color: '#ff9fb0', fontSize: 12.5 }}>{formatMoney(Number(tx.amt) || 0)}</span>
                </div>)}
            </div>
        </Card> : null}
    </>;
}

/* ------------------------------------------------------------------ budgets */
export function Budgets({ wallet }: { wallet: W }) {
    const [cat, setCat] = useState(EXPENSE_CATS[0]);
    const [limit, setLimit] = useState('');
    const toast = useToast();
    const month = todayISO().slice(0, 7);
    const spentByCat: Record<string, number> = {};
    wallet.allTx.forEach((tx: Tx) => {
        if (tx.t !== 'out' || tx.d.slice(0, 7) !== month) return;
        const key = tx.c || 'تانية';
        spentByCat[key] = (spentByCat[key] || 0) + (Number(tx.amt) || 0);
    });
    const totalLimit = wallet.budgets.reduce((s: number, i: any) => s + (Number(i.limit) || 0), 0);
    const totalSpent = wallet.budgets.reduce((s: number, i: any) => s + (spentByCat[i.cat] || 0), 0);

    const save = () => {
        const value = Number(limit);
        if (!value || value <= 0) { toast.show('اكتب مبلغ الحد الأول.'); return; }
        const existing = wallet.budgets.filter((item: any) => item.cat === cat)[0];
        if (existing) {
            wallet.setBudgets(wallet.budgets.map((item: any) => item.id === existing.id ? { ...item, limit: value } : item));
            toast.show(`اتغيّر حد «${cat}».`);
        } else {
            wallet.setBudgets(wallet.budgets.concat([{ id: newId('bd'), cat, limit: value }]));
            toast.show(`اتضاف حد لـ «${cat}».`);
        }
        setLimit('');
    };

    return <>
        <ScreenHead title="الميزانيات" icon="pie" onBack={() => back()} />
        <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Donut size={112} center={totalLimit > 0 ? `${Math.round((totalSpent / totalLimit) * 100)}%` : '0%'} label="مستخدم"
                    segments={[{ value: totalSpent, color: '#f5b83d' }, { value: Math.max(totalLimit - totalSpent, 1), color: '#22e07a' }]} />
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>إجمالي الميزانية الشهرية</div>
                    <div style={{ fontSize: 22, fontWeight: 800 }}><Amount value={totalLimit} /></div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-2)', marginTop: 4 }}>اتصرف منها {formatMoney(totalSpent)}</div>
                </div>
            </div>
        </Card>

        <Card>
            <SectionHead title="حدود الشهر" />
            <div className="w-bars" style={{ marginTop: 10 }}>
                {wallet.budgets.length === 0
                    ? <Empty icon="pie" title="لسه مفيش حدود" note="حدد أول ميزانية من تحت، مثلًا «أكل وشرب» بـ3000 ج.م." />
                    : wallet.budgets.map((item: any) => {
                        const spent = spentByCat[item.cat] || 0;
                        const share = item.limit > 0 ? Math.round((spent / item.limit) * 100) : 0;
                        const over = spent > item.limit;
                        const look = catStyle(item.cat);
                        return <div className="w-bar-row" key={item.id} style={{ '--cat': over ? '#ff6b81' : look.color } as React.CSSProperties}>
                            <div className="w-bar-head">
                                <span className="w-bar-name"><span className="w-cat"><Icon name={look.icon} size={14} /></span>{item.cat}</span>
                                <span className="w-bar-value">{formatMoney(spent)} من {formatMoney(item.limit)} · {share}%</span>
                            </div>
                            <Bar share={share} color={over ? '#ff6b81' : look.color} />
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: 10.5, color: over ? '#ff9fb0' : 'var(--muted)', fontWeight: 700 }}>
                                    {over ? `عدّيت الحد بـ ${formatMoney(spent - item.limit)}` : `فاضل ${formatMoney(item.limit - spent)}`}
                                </span>
                                <button type="button" className="w-pill is-pink"
                                    onClick={() => wallet.setBudgets(wallet.budgets.filter((row: any) => row.id !== item.id))}>حذف</button>
                            </div>
                        </div>;
                    })}
            </div>
        </Card>

        <Card>
            <SectionHead title="حد جديد" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <div className="w-chip-wrap">
                    {EXPENSE_CATS.map((name) => <button key={name} type="button"
                        className={`w-chip${cat === name ? ' is-on' : ''}`}
                        style={{ '--acc': catStyle(name).color } as React.CSSProperties}
                        onClick={() => setCat(name)}>
                        <span className="w-chip-ico"><Icon name={catStyle(name).icon} size={14} /></span>{name}
                    </button>)}
                </div>
                <Field label="الحد الشهري" value={limit} onChange={(value) => setLimit(cleanAmount(value))} ltr />
                <Btn onClick={save}>احفظ الحد</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ goals */
export function Goals({ wallet }: { wallet: W }) {
    const [title, setTitle] = useState('');
    const [target, setTarget] = useState('');
    const [date, setDate] = useState('');
    const [adding, setAdding] = useState('');
    const [amount, setAmount] = useState('');
    const toast = useToast();

    const totalTarget = wallet.goals.reduce((s: number, g: any) => s + (Number(g.target) || 0), 0);
    const totalSaved = wallet.goals.reduce((s: number, g: any) => s + (Number(g.saved) || 0), 0);

    const add = () => {
        const value = Number(target);
        if (!title.trim() || !value || value <= 0) { toast.show('اكتب اسم الهدف والمبلغ المطلوب.'); return; }
        wallet.setGoals(wallet.goals.concat([{ id: newId('goal'), title: title.trim(), target: value, saved: 0, d: date }]));
        setTitle(''); setTarget(''); setDate('');
        toast.show('اتضاف الهدف.');
    };

    const put = (id: string) => {
        const value = Number(amount);
        if (!value || value <= 0) { toast.show('اكتب المبلغ اللي هتحوشه.'); return; }
        wallet.setGoals(wallet.goals.map((goal: any) => goal.id === id ? { ...goal, saved: (Number(goal.saved) || 0) + value } : goal));
        setAdding(''); setAmount('');
        toast.show('اتضاف للحصالة.');
    };

    return <>
        <ScreenHead title="الأهداف والمدخرات" icon="target" onBack={() => back()} />
        <Card>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>إجمالي الأهداف النشطة</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 }}>
                <div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}><Amount value={totalSaved} /></div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-2)' }}>من أصل {formatMoney(totalTarget)}</div>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--green)' }}>
                    {totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}%
                </div>
            </div>
            <div style={{ marginTop: 10 }}><Bar share={totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0} color="#22e07a" height={10} /></div>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {wallet.goals.length === 0 ? <Card><Empty icon="target" title="لسه مفيش أهداف" note="ضيف هدفك الأول من تحت." /></Card>
                : wallet.goals.map((goal: any) => {
                    const saved = Number(goal.saved) || 0;
                    const share = goal.target > 0 ? Math.round((saved / goal.target) * 100) : 0;
                    const finished = saved >= goal.target;
                    const color = finished ? '#22e07a' : '#38bdf8';
                    return <div className="w-goal" key={goal.id} style={{ '--cat': color } as React.CSSProperties}>
                        <div className="w-goal-ring">{share}%</div>
                        <div className="w-goal-main">
                            <span className="w-goal-title"><Icon name="flag" size={15} />{goal.title}</span>
                            <span className="w-goal-meta">
                                <span>الهدف: {formatMoney(goal.target)}</span>
                                <span>المدخر: {formatMoney(saved)}</span>
                                {goal.d ? <span>لحد {formatDateAr(goal.d)}</span> : null}
                            </span>
                            <Bar share={share} color={color} height={7} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <button type="button" className="w-pill is-blue" onClick={() => { setAdding(adding === goal.id ? '' : goal.id); setAmount(''); }}>حوش</button>
                            <button type="button" className="w-pill is-pink"
                                onClick={() => wallet.setGoals(wallet.goals.filter((row: any) => row.id !== goal.id))}>حذف</button>
                        </div>
                        {adding === goal.id ? <div style={{ position: 'absolute', insetInline: 10, bottom: 8, background: 'rgba(4,12,24,.95)', padding: 8, borderRadius: 12, display: 'flex', gap: 6, border: '1px solid var(--line)' }}>
                            <input className="w-input" style={{ minHeight: 38 }} dir="ltr" placeholder="المبلغ" value={amount}
                                onChange={(event) => setAmount(cleanAmount(event.target.value))} />
                            <button type="button" className="w-btn is-primary is-small" onClick={() => put(goal.id)}>ضيف</button>
                        </div> : null}
                    </div>;
                })}
        </div>

        <Card>
            <SectionHead title="هدف جديد" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم الهدف" value={title} onChange={setTitle} placeholder="مثال: تجهيز الشقة" />
                <Field label="المبلغ المطلوب" value={target} onChange={(value) => setTarget(cleanAmount(value))} ltr />
                <DateField label="لحد تاريخ (اختياري)" value={date} onChange={setDate} />
                <Btn onClick={add}><Plus size={18} /> ضيف الهدف</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ debts */
export function Debts({ wallet }: { wallet: W }) {
    const [who, setWho] = useState('');
    const [amt, setAmt] = useState('');
    const [dir, setDir] = useState('they');
    const [note, setNote] = useState('');
    const toast = useToast();
    const open = wallet.debts.filter((item: any) => !item.done);
    const they = open.filter((item: any) => item.dir === 'they');
    const me = open.filter((item: any) => item.dir === 'me');
    const theyTotal = they.reduce((sum: number, item: any) => sum + (Number(item.amt) || 0), 0);
    const meTotal = me.reduce((sum: number, item: any) => sum + (Number(item.amt) || 0), 0);

    const add = () => {
        const value = Number(amt);
        if (!who.trim() || !value || value <= 0) { toast.show('اكتب الاسم والمبلغ.'); return; }
        wallet.setDebts(wallet.debts.concat([{ id: newId('debt'), who: who.trim(), amt: value, dir, n: note.trim() }]));
        setWho(''); setAmt(''); setNote('');
        toast.show('اتضاف الدين.');
    };

    const row = (item: any) => <div className="w-list-line" key={item.id}>
        <span>
            <span className="t" style={{ display: 'block' }}>{item.who}</span>
            {item.n ? <span className="s">{item.n}</span> : null}
        </span>
        <span style={{ fontWeight: 800, fontSize: 13, color: item.dir === 'they' ? '#7ff0b3' : '#ff9fb0' }}>{formatMoney(item.amt)}</span>
        <button type="button" className="w-pill is-green"
            onClick={() => wallet.setDebts(wallet.debts.map((d: any) => d.id === item.id ? { ...d, done: true } : d))}>خلص</button>
    </div>;

    return <>
        <ScreenHead title="الديون" icon="handshake" onBack={() => back()} />
        <div className="w-grid-2">
            <Card style={{ padding: 12 }}>
                <div style={{ fontSize: 10.5, color: 'var(--muted)', fontWeight: 700 }}>ليّا عند الناس</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#7ff0b3' }}><Amount value={theyTotal} /></div>
            </Card>
            <Card style={{ padding: 12 }}>
                <div style={{ fontSize: 10.5, color: 'var(--muted)', fontWeight: 700 }}>عليّا للناس</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#ff9fb0' }}><Amount value={meTotal} /></div>
            </Card>
        </div>
        <Card>
            <SectionHead title="ليّا عند الناس" />
            <div style={{ marginTop: 6 }}>{they.length === 0 ? <Empty icon="handshake" title="مفيش حد مديون لك" /> : they.map(row)}</div>
        </Card>
        <Card>
            <SectionHead title="عليّا للناس" />
            <div style={{ marginTop: 6 }}>{me.length === 0 ? <Empty icon="handshake" title="مفيش عليك حاجة" /> : me.map(row)}</div>
        </Card>
        <Card>
            <SectionHead title="دين جديد" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Chips options={[{ value: 'they', label: 'ليّا عند الناس' }, { value: 'me', label: 'عليّا للناس' }]} value={dir} onChange={setDir} />
                <Field label="الاسم" value={who} onChange={setWho} />
                <Field label="المبلغ" value={amt} onChange={(value) => setAmt(cleanAmount(value))} ltr />
                <Field label="ملاحظة (اختياري)" value={note} onChange={setNote} />
                <Btn onClick={add}><Plus size={18} /> ضيف الدين</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ assets */
export function Assets({ wallet }: { wallet: W }) {
    const [title, setTitle] = useState('');
    const [value, setValue] = useState('');
    const [note, setNote] = useState('');
    const toast = useToast();
    const total = wallet.assets.reduce((sum: number, item: any) => sum + (Number(item.value) || 0), 0);

    const add = () => {
        const amount = Number(value);
        if (!title.trim() || !amount || amount <= 0) { toast.show('اكتب اسم الأصل وقيمته.'); return; }
        wallet.setAssets(wallet.assets.concat([{ id: newId('asset'), title: title.trim(), value: amount, n: note.trim() }]));
        setTitle(''); setValue(''); setNote('');
        toast.show('اتضاف الأصل.');
    };

    return <>
        <ScreenHead title="الأصول" icon="package" onBack={() => back()} />
        <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>إجمالي قيمة الأصول</div>
                    <div style={{ fontSize: 25, fontWeight: 800 }}><Amount value={total} /></div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-2)', marginTop: 4 }}>الكاش في الحسابات: {formatMoney(wallet.total)}</div>
                </div>
                <span style={{ width: 52, height: 52, borderRadius: 18, display: 'grid', placeItems: 'center', background: 'rgba(245,184,61,.12)', border: '1px solid rgba(245,184,61,.32)', color: 'var(--gold)' }}>
                    <Icon name="package" size={24} />
                </span>
            </div>
            <div className="w-total-strip" style={{ marginTop: 10 }}>
                <span>الإجمالي مع الأصول</span><b>{formatMoney(wallet.total + total)}</b>
            </div>
        </Card>
        <Card>
            <SectionHead title="أصولك" />
            <div style={{ marginTop: 6 }}>
                {wallet.assets.length === 0 ? <Empty icon="package" title="لسه مفيش أصول" note="ضيف أول أصل من تحت: اسمه وقيمته." />
                    : wallet.assets.map((item: any) => <div className="w-list-line" key={item.id}>
                        <span>
                            <span className="t" style={{ display: 'block' }}>{item.title}</span>
                            {item.n ? <span className="s">{item.n}</span> : null}
                        </span>
                        <span style={{ fontWeight: 800, fontSize: 13, color: '#ffd782' }}>{formatMoney(item.value)}</span>
                        <button type="button" className="w-pill is-pink"
                            onClick={() => wallet.setAssets(wallet.assets.filter((row: any) => row.id !== item.id))}>حذف</button>
                    </div>)}
            </div>
        </Card>
        <Card>
            <SectionHead title="أصل جديد" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم الأصل" value={title} onChange={setTitle} placeholder="مثال: شقة سكنية" />
                <Field label="قيمته دلوقتي" value={value} onChange={(input) => setValue(cleanAmount(input))} ltr />
                <Field label="ملاحظة (اختياري)" value={note} onChange={setNote} />
                <Btn onClick={add}><Plus size={18} /> ضيف الأصل</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ shopping lists */
export function Lists({ wallet }: { wallet: W }) {
    const [title, setTitle] = useState('');
    const [acc, setAcc] = useState(wallet.accounts[0] ? wallet.accounts[0].id : '');
    const [open, setOpen] = useState('');
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const toast = useToast();

    const addList = () => {
        if (!title.trim()) { toast.show('اكتب اسم القايمة.'); return; }
        const id = newId('list');
        wallet.setLists(wallet.lists.concat([{ id, title: title.trim(), a: acc, items: [] }]));
        setTitle(''); setOpen(id);
        toast.show('اتعملت القايمة.');
    };

    const addItem = (listId: string) => {
        if (!name.trim()) { toast.show('اكتب اسم الحاجة.'); return; }
        const amount = Number(price) || 0;
        wallet.setLists(wallet.lists.map((list: any) => list.id === listId
            ? { ...list, items: list.items.concat([{ id: newId('item'), name: name.trim(), price: amount > 0 ? amount : undefined }]) }
            : list));
        setName(''); setPrice('');
    };

    const buy = (listId: string, itemId: string) => {
        const list = wallet.lists.filter((row: any) => row.id === listId)[0];
        const item = list ? list.items.filter((row: any) => row.id === itemId)[0] : undefined;
        if (!list || !item) return;
        if (item.price && item.price > 0) {
            wallet.addTx({ id: newId('tx'), d: todayISO(), t: 'out', amt: item.price, a: list.a, c: 'تانية', n: item.name });
            toast.show(`اتسجلت حركة: ${item.name} بمبلغ ${formatMoney(item.price)}.`);
        } else {
            toast.show('اتعلم عليها كأنها اتجابت.');
        }
        wallet.setLists(wallet.lists.map((row: any) => row.id === listId
            ? { ...row, items: row.items.map((one: any) => one.id === itemId ? { ...one, bought: true } : one) } : row));
    };

    return <>
        <ScreenHead title="قوائم المشتريات" icon="cart" onBack={() => back()} />
        {wallet.lists.length === 0 ? <Card><Empty icon="cart" title="لسه مفيش قوايم" note="اعمل قايمة من تحت، مثلًا «سوبر ماركت»." /></Card> : null}
        {wallet.lists.map((list: any) => {
            const left = list.items.filter((item: any) => !item.bought);
            const done = list.items.filter((item: any) => item.bought);
            const sum = left.reduce((total: number, item: any) => total + (Number(item.price) || 0), 0);
            const share = list.items.length > 0 ? Math.round((done.length / list.items.length) * 100) : 0;
            return <Card key={list.id}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 46, height: 46, borderRadius: '50%', display: 'grid', placeItems: 'center', border: '3px solid #22e07a', fontSize: 11.5, fontWeight: 800, color: '#fff', flex: 'none' }}>{share}%</div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 800 }}>{list.title}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--muted)', fontWeight: 600 }}>
                            {accountName(wallet, list.a)} · {done.length} / {list.items.length} عناصر{sum > 0 ? ` · ${formatMoney(sum)}` : ''}
                        </div>
                    </div>
                    <button type="button" className="w-pill is-pink"
                        onClick={() => wallet.setLists(wallet.lists.filter((row: any) => row.id !== list.id))}>حذف</button>
                </div>
                <div style={{ marginTop: 8 }}><Bar share={share} color="#22e07a" height={7} /></div>
                <div style={{ marginTop: 8 }}>
                    {left.concat(done).map((item: any) => <div className="w-list-line" key={item.id}>
                        <span style={{ opacity: item.bought ? 0.55 : 1 }}>
                            <span className="t" style={{ display: 'block', textDecoration: item.bought ? 'line-through' : 'none' }}>{item.name}</span>
                            {item.price ? <span className="s">{formatMoney(item.price)}</span> : null}
                        </span>
                        <div style={{ display: 'flex', gap: 5 }}>
                            {item.bought
                                ? <button type="button" className="w-pill is-blue" onClick={() => wallet.setLists(wallet.lists.map((row: any) => row.id === list.id
                                    ? { ...row, items: row.items.map((one: any) => one.id === item.id ? { ...one, bought: false } : one) } : row))}>رجّعها</button>
                                : <button type="button" className="w-pill is-green" onClick={() => buy(list.id, item.id)}>اشتريت</button>}
                            <button type="button" className="w-pill is-pink" onClick={() => wallet.setLists(wallet.lists.map((row: any) => row.id === list.id
                                ? { ...row, items: row.items.filter((one: any) => one.id !== item.id) } : row))}>حذف</button>
                        </div>
                    </div>)}
                </div>
                {open === list.id ? <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <input className="w-input" style={{ minHeight: 42 }} placeholder="اسم الحاجة" value={name} onChange={(event) => setName(event.target.value)} />
                    <input className="w-input" style={{ minHeight: 42, maxWidth: 100 }} dir="ltr" placeholder="السعر" value={price}
                        onChange={(event) => setPrice(cleanAmount(event.target.value))} />
                    <button type="button" className="w-btn is-primary is-small" onClick={() => addItem(list.id)}>ضيف</button>
                </div> : <button type="button" className="w-more-link" style={{ marginTop: 8 }}
                    onClick={() => { setOpen(list.id); setName(''); setPrice(''); }}>+ ضيف حاجة</button>}
            </Card>;
        })}
        <Card>
            <SectionHead title="قايمة جديدة" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم القايمة" value={title} onChange={setTitle} placeholder="مثال: مستلزمات البيت" />
                <span className="w-field-label">تتسجل على أنهي حساب</span>
                <AccountChips wallet={wallet} value={acc} onChange={setAcc} />
                <Btn onClick={addList}><Plus size={18} /> اعمل القايمة</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ planned */
export function PlannedScreen({ wallet }: { wallet: W }) {
    const first = wallet.accounts[0] ? wallet.accounts[0].id : '';
    const [title, setTitle] = useState('');
    const [amt, setAmt] = useState('');
    const [acc, setAcc] = useState(first);
    const [cat, setCat] = useState(EXPENSE_CATS[0]);
    const [date, setDate] = useState(todayISO());
    const [repeat, setRepeat] = useState('once');
    const toast = useToast();
    const open = wallet.planned.filter((item: any) => !item.done).sort((a: any, b: any) => (a.d < b.d ? -1 : 1));
    const done = wallet.planned.filter((item: any) => item.done);

    const add = () => {
        const value = Number(amt);
        if (!title.trim() || !value || value <= 0) { toast.show('اكتب اسم الدفعة والمبلغ.'); return; }
        wallet.setPlanned(wallet.planned.concat([{ id: newId('plan'), title: title.trim(), amt: value, a: acc || first, d: date || todayISO(), cat, repeat }]));
        setTitle(''); setAmt('');
        toast.show('اتضافت الدفعة.');
    };

    const pay = (item: any) => {
        wallet.addTx({ id: newId('tx'), d: todayISO(), t: 'out', amt: item.amt, a: item.a, c: item.cat || 'تانية', n: item.title });
        toast.show(`اتسجلت «${item.title}» في الحساب.`);
        wallet.setPlanned(wallet.planned.map((row: any) => row.id === item.id ? { ...row, done: true } : row));
    };

    return <>
        <ScreenHead title="المدفوعات المخططة" icon="calendar" onBack={() => back()} />
        <Card>
            <SectionHead title="الدفعات الجاية" />
            <div style={{ marginTop: 6 }}>
                {open.length === 0 ? <Empty icon="calendar" title="مفيش دفعات مخططة" note="ضيف مثلًا «إيجار الشهر» أو «نت البيت»." />
                    : open.map((item: any) => <div className="w-list-line" key={item.id}>
                        <span>
                            <span className="t" style={{ display: 'block' }}>{item.title}</span>
                            <span className="s">{accountName(wallet, item.a)} · {dayLabel(item.d)}{item.repeat === 'month' ? ' · كل شهر' : ''}</span>
                        </span>
                        <span style={{ fontWeight: 800, fontSize: 13 }}>{formatMoney(item.amt)}</span>
                        <div style={{ display: 'flex', gap: 5 }}>
                            <button type="button" className="w-pill is-green" onClick={() => pay(item)}>سجّلها</button>
                            <button type="button" className="w-pill is-pink"
                                onClick={() => wallet.setPlanned(wallet.planned.filter((row: any) => row.id !== item.id))}>حذف</button>
                        </div>
                    </div>)}
            </div>
            {done.length > 0 ? <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 8 }}>{done.length} دفعة خلصت واتسجلت.</div> : null}
        </Card>
        <Card>
            <SectionHead title="دفعة جديدة" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم الدفعة" value={title} onChange={setTitle} />
                <Field label="المبلغ" value={amt} onChange={(value) => setAmt(cleanAmount(value))} ltr />
                <span className="w-field-label">الحساب</span>
                <AccountChips wallet={wallet} value={acc} onChange={setAcc} />
                <span className="w-field-label">الفئة</span>
                <div className="w-chip-wrap">
                    {EXPENSE_CATS.map((name) => <button key={name} type="button"
                        className={`w-chip${cat === name ? ' is-on' : ''}`} style={{ '--acc': catStyle(name).color } as React.CSSProperties}
                        onClick={() => setCat(name)}>{name}</button>)}
                </div>
                <DateField label="الميعاد" value={date} onChange={setDate} />
                <Chips options={[{ value: 'once', label: 'مرة واحدة' }, { value: 'month', label: 'كل شهر' }]} value={repeat} onChange={setRepeat} />
                <Btn onClick={add}><Plus size={18} /> ضيف الدفعة</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ warranties */
export function Warranties({ wallet }: { wallet: W }) {
    const [product, setProduct] = useState('');
    const [until, setUntil] = useState('');
    const [note, setNote] = useState('');
    const toast = useToast();
    const add = () => {
        if (!product.trim() || !until) { toast.show('اكتب اسم الحاجة وتاريخ نهاية الضمان.'); return; }
        wallet.setWarranties(wallet.warranties.concat([{ id: newId('wr'), product: product.trim(), until, n: note.trim() }]));
        setProduct(''); setUntil(''); setNote('');
        toast.show('اتضاف الضمان.');
    };
    const sorted = wallet.warranties.slice().sort((a: any, b: any) => (a.until < b.until ? -1 : 1));
    return <>
        <ScreenHead title="الضمانات" icon="shield" onBack={() => back()} />
        <Card>
            <SectionHead title="ضماناتك" />
            <div style={{ marginTop: 6 }}>
                {sorted.length === 0 ? <Empty icon="shield" title="لسه مفيش ضمانات" />
                    : sorted.map((item: any) => {
                        const left = Math.round((new Date(item.until + 'T00:00:00').getTime() - new Date(todayISO() + 'T00:00:00').getTime()) / 86400000);
                        const tone = left < 0 ? 'is-pink' : left <= 30 ? 'is-gold' : 'is-green';
                        return <div className="w-list-line" key={item.id}>
                            <span>
                                <span className="t" style={{ display: 'block' }}>{item.product}</span>
                                <span className="s">{item.n ? `${item.n} · ` : ''}لحد {formatDateAr(item.until)}</span>
                            </span>
                            <span className={`w-pill ${tone}`}>{left < 0 ? 'خلص' : left === 0 ? 'النهاردة' : `${left} يوم`}</span>
                            <button type="button" className="w-pill is-pink"
                                onClick={() => wallet.setWarranties(wallet.warranties.filter((row: any) => row.id !== item.id))}>حذف</button>
                        </div>;
                    })}
            </div>
        </Card>
        <Card>
            <SectionHead title="ضمان جديد" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم الحاجة" value={product} onChange={setProduct} />
                <DateField label="الضمان لحد تاريخ" value={until} onChange={setUntil} />
                <Field label="ملاحظة (اختياري)" value={note} onChange={setNote} />
                <Btn onClick={add}><Plus size={18} /> ضيف الضمان</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ loyalty */
export function Loyalty({ wallet }: { wallet: W }) {
    const [store, setStore] = useState('');
    const [number, setNumber] = useState('');
    const toast = useToast();
    const add = () => {
        if (!store.trim() || !number.trim()) { toast.show('اكتب اسم المحل ورقم الكارت.'); return; }
        wallet.setLoyalty(wallet.loyalty.concat([{ id: newId('loy'), store: store.trim(), number: number.trim() }]));
        setStore(''); setNumber('');
        toast.show('اتضاف الكارت.');
    };
    return <>
        <ScreenHead title="كروت الولاء" icon="card" onBack={() => back()} />
        <Card>
            <SectionHead title="كروتك" />
            <div style={{ marginTop: 6 }}>
                {wallet.loyalty.length === 0 ? <Empty icon="card" title="لسه مفيش كروت" />
                    : wallet.loyalty.map((item: any) => <div className="w-list-line" key={item.id}>
                        <span>
                            <span className="t" style={{ display: 'block' }}>{item.store}</span>
                            <span className="s" dir="ltr">{item.number}</span>
                        </span>
                        <button type="button" className="w-pill is-blue"
                            onClick={() => { navigator.clipboard.writeText(item.number); toast.show('اتنسخ الرقم.'); }}>انسخ</button>
                        <button type="button" className="w-pill is-pink"
                            onClick={() => wallet.setLoyalty(wallet.loyalty.filter((row: any) => row.id !== item.id))}>حذف</button>
                    </div>)}
            </div>
        </Card>
        <Card>
            <SectionHead title="كارت جديد" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم المحل" value={store} onChange={setStore} />
                <Field label="رقم الكارت" value={number} onChange={setNumber} ltr />
                <Btn onClick={add}><Plus size={18} /> ضيف الكارت</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ rates */
export function Rates({ wallet }: { wallet: W }) {
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [rate, setRate] = useState('');
    const [pick, setPick] = useState('');
    const [amount, setAmount] = useState('');
    const toast = useToast();
    const add = () => {
        const value = Number(rate);
        if (!code.trim() || !value || value <= 0) { toast.show('اكتب كود العملة وسعرها بالجنيه.'); return; }
        const id = newId('rate');
        wallet.setRates(wallet.rates.concat([{ id, code: code.trim().toUpperCase(), name: name.trim() || code.trim().toUpperCase(), rate: value }]));
        setCode(''); setName(''); setRate(''); setPick(id);
        toast.show('اتضاف السعر.');
    };
    const chosen = wallet.rates.filter((item: any) => item.id === pick)[0] || wallet.rates[0];
    const entered = Number(amount) || 0;
    const result = chosen ? entered * (Number(chosen.rate) || 0) : 0;
    return <>
        <ScreenHead title="أسعار العملات" icon="exchange" onBack={() => back()} />
        <Card>
            <SectionHead title="العملات" />
            <div style={{ marginTop: 6 }}>
                {wallet.rates.length === 0 ? <Empty icon="exchange" title="لسه مفيش عملات" note="ضيف الدولار أو اليورو وسعره النهاردة." />
                    : wallet.rates.map((item: any) => <div className="w-list-line" key={item.id}>
                        <span>
                            <span className="t" style={{ display: 'block' }}>{item.name}</span>
                            <span className="s" dir="ltr">{item.code}</span>
                        </span>
                        <span style={{ fontWeight: 800, fontSize: 13 }}>{formatMoney(item.rate)}</span>
                        <button type="button" className="w-pill is-pink"
                            onClick={() => wallet.setRates(wallet.rates.filter((row: any) => row.id !== item.id))}>حذف</button>
                    </div>)}
            </div>
        </Card>
        {wallet.rates.length > 0 ? <Card>
            <SectionHead title="حوّل فلوس" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Chips options={wallet.rates.map((item: any) => ({ value: item.id, label: item.code }))} value={chosen ? chosen.id : ''} onChange={setPick} />
                <Field label="المبلغ بالعملة" value={amount} onChange={(input) => setAmount(cleanAmount(input))} ltr />
                {chosen && entered > 0 ? <div className="w-total-strip"><span>يعني بالجنيه</span><b>{formatMoney(result)}</b></div> : null}
            </div>
        </Card> : null}
        <Card>
            <SectionHead title="عملة جديدة" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="كود العملة" value={code} onChange={setCode} placeholder="USD" ltr />
                <Field label="اسمها" value={name} onChange={setName} />
                <Field label="سعرها بالجنيه" value={rate} onChange={(input) => setRate(cleanAmount(input))} ltr />
                <Btn onClick={add}><Plus size={18} /> ضيف العملة</Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ backup */
export function Backup({ wallet }: { wallet: W }) {
    const [paste, setPaste] = useState('');
    const [confirmRestore, setConfirmRestore] = useState(false);
    const toast = useToast();

    const doRestore = () => {
        try {
            const parsed = JSON.parse(paste);
            if (!parsed || !Array.isArray(parsed.accounts) || typeof parsed.tx !== 'object') throw new Error('bad');
            const months: Record<string, Tx[]> = {};
            Object.keys(parsed.tx).forEach((month) => { if (Array.isArray(parsed.tx[month])) months[month] = parsed.tx[month]; });
            wallet.restoreData({ accounts: parsed.accounts, tx: months, extra: parsed.extra });
            setPaste(''); setConfirmRestore(false);
            toast.show('اترجعت النسخة الاحتياطية.');
        } catch (err) {
            toast.show('الكود مش مقروء. اتأكد إنك ناسخ النسخة كلها.');
            setConfirmRestore(false);
        }
    };

    return <>
        <ScreenHead title="النسخة الاحتياطية" icon="save" onBack={() => back()} />
        <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Btn variant="ghost" onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(wallet.exportData()));
                    toast.show('اتنسخت نسختك الاحتياطية.');
                }}><Icon name="copy" size={17} /> انسخ نسختي الاحتياطية</Btn>
                <Btn variant="primary" onClick={() => {
                    const blob = new Blob([JSON.stringify(wallet.exportData(), null, 2)], { type: 'application/json' });
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = 'my-wallet-backup-' + todayISO() + '.json';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
                    toast.show('اتنزل ملف النسخة الاحتياطية على جهازك.');
                }}><Icon name="save" size={17} /> نزّل نسخة احتياطية على جهازي</Btn>
                <span className="w-field-label">الصق نسخة قديمة هنا للاسترجاع</span>
                <textarea className="w-input" dir="ltr" rows={5} value={paste} onChange={(event) => setPaste(event.target.value)} placeholder="{ ... }" />
                <Btn variant="ghost" onClick={() => {
                    if (!paste.trim()) { toast.show('الصق النسخة الأول.'); return; }
                    if (confirmRestore) doRestore(); else setConfirmRestore(true);
                }}>{confirmRestore ? 'متأكد؟ البيانات هتتستبدل' : 'استرجع من النسخة'}</Btn>
                {wallet.message ? <div className="w-help">{wallet.message}</div> : null}
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ settings */
export function Settings({ wallet, sync }: { wallet: W; sync: ReturnType<typeof useSync> }) {
    const [mail, setMail] = useState('');
    const [pass, setPass] = useState('');
    const [confirmClear, setConfirmClear] = useState(false);
    const toast = useToast();
    const label = sync.status === 'synced' ? 'متزامن' : sync.status === 'syncing' ? 'بزامن…' : sync.status === 'pending' ? 'مستني نت' : sync.status === 'conflict' ? 'في نسخة أحدث' : sync.status === 'error' ? 'مشكلة' : 'مش داخل';

    const clear = () => {
        wallet.restoreData({ accounts: DEFAULT_ACCOUNTS, tx: {} });
        setConfirmClear(false);
        toast.show('اتمسحت الحركات ورجعت الحسابات لحالتها الأولى.');
    };

    return <>
        <ScreenHead title="الإعدادات" icon="gear" onBack={() => back()} />
        {syncConfigured() ? <Card>
            <SectionHead title="المزامنة السحابية" />
            <div style={{ marginTop: 8 }}>
                {sync.email ? <>
                    <div className="w-kv"><dt>الحساب</dt><dd>{sync.email}</dd></div>
                    <div className="w-kv"><dt>الحالة</dt><dd style={{ color: sync.status === 'synced' ? '#7ff0b3' : '#ffd782' }}>{label}</dd></div>
                    <div className="w-kv"><dt>آخر مزامنة</dt><dd>{sync.at ? new Date(sync.at).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</dd></div>
                    {sync.error ? <div className="w-help">{sync.error}</div> : null}
                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <Btn onClick={() => sync.pullForce()}>استرجاع من السحابة</Btn>
                        <Btn variant="ghost" onClick={() => sync.syncNow()}>ارفع دلوقتي</Btn>
                        <Btn variant="ghost" onClick={() => sync.leave()}>خروج</Btn>
                    </div>
                </> : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Field label="الإيميل" value={mail} onChange={setMail} ltr />
                    <Field label="الباسورد" value={pass} onChange={setPass} type="password" ltr />
                    <div style={{ display: 'flex', gap: 8 }}>
                        <Btn onClick={() => sync.signIn(mail.trim(), pass)}>دخول</Btn>
                        <Btn variant="ghost" onClick={() => sync.signUp(mail.trim(), pass)}>حساب جديد</Btn>
                    </div>
                    {sync.error ? <div className="w-help">{sync.error}</div> : null}
                </div>}
            </div>
        </Card> : null}
        <Card>
            <SectionHead title="بياناتك" />
            <div style={{ marginTop: 8 }}>
                <div className="w-kv"><dt>عدد الحسابات</dt><dd>{wallet.accounts.length}</dd></div>
                <div className="w-kv"><dt>عدد الحركات</dt><dd>{wallet.allTx.length}</dd></div>
                <div className="w-kv"><dt>الشهور المسجلة</dt><dd>{wallet.months.length}</dd></div>
            </div>
        </Card>
        <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Btn variant="ghost" onClick={() => back('/backup')}>افتح النسخة الاحتياطية</Btn>
                <Btn variant="danger" onClick={() => { if (confirmClear) clear(); else setConfirmClear(true); }}>
                    {confirmClear ? 'متأكد؟ هتمسح كل حاجة' : 'امسح كل البيانات'}
                </Btn>
            </div>
        </Card>
        <Toast text={toast.text} />
    </>;
}

/* ------------------------------------------------------------------ help / more */
export function Help() {
    return <>
        <ScreenHead title="مساعدة" icon="help" onBack={() => back()} />
        <Card>
            <div className="w-help">
                <b>إزاي أسجل حركة؟</b><br />
                من الزرار الأخضر في النص تحت، اختار مصروف أو دخل أو تحويل، اكتب المبلغ، اختار الحساب والفئة، واحفظ.
            </div>
        </Card>
        <Card>
            <div className="w-help">
                <b>بياناتي محفوظة فين؟</b><br />
                كل حاجة محفوظة على جهازك، ولو سجلت دخول في الإعدادات بتتزامن مع حسابك السحابي. تقدر تنزل نسخة احتياطية من شاشة النسخة الاحتياطية.
            </div>
        </Card>
        <Card>
            <div className="w-help">
                <b>الأيقونات والألوان</b><br />
                كل حساب ليه أيقونة ولون. لما تكتب اسم زي «فودافون» أو «كارت»، التطبيق يقترح اللون والأيقونة المناسبين، وتقدر تغيّرهم.
            </div>
        </Card>
    </>;
}

export function More() {
    const items = [
        { to: '/accounts', label: 'الحسابات', icon: 'wallet', color: '#38bdf8' },
        { to: '/expenses', label: 'المصروفات', icon: 'cart', color: '#f472b6' },
        { to: '/income', label: 'الإيرادات', icon: 'trend', color: '#22e07a' },
        { to: '/report', label: 'التقارير', icon: 'chart', color: '#a78bfa' },
        { to: '/budgets', label: 'الميزانيات', icon: 'pie', color: '#c084fc' },
        { to: '/goals', label: 'الأهداف', icon: 'target', color: '#22d3ee' },
        { to: '/debts', label: 'الديون', icon: 'handshake', color: '#f5b83d' },
        { to: '/assets', label: 'الأصول', icon: 'package', color: '#fbbf24' },
        { to: '/lists', label: 'قوائم المشتريات', icon: 'cart', color: '#f472b6' },
        { to: '/planned', label: 'المدفوعات', icon: 'calendar', color: '#38bdf8' },
        { to: '/warranties', label: 'الضمانات', icon: 'shield', color: '#22e07a' },
        { to: '/loyalty', label: 'كروت الولاء', icon: 'card', color: '#a78bfa' },
        { to: '/rates', label: 'العملات', icon: 'exchange', color: '#f5b83d' },
        { to: '/backup', label: 'النسخة الاحتياطية', icon: 'save', color: '#22d3ee' },
        { to: '/settings', label: 'الإعدادات', icon: 'gear', color: '#94a3b8' },
        { to: '/help', label: 'مساعدة', icon: 'help', color: '#38bdf8' },
    ];
    return <>
        <ScreenHead title="كل الشاشات" icon="layers" onBack={() => back()} />
        <div className="w-more-grid">
            {items.map((item) => <a key={item.to} href={`#${item.to}`} className="w-tile"
                style={{ '--tile-color': item.color, '--tile-glow': `${item.color}22` } as React.CSSProperties}>
                <span className="w-tile-ico"><Icon name={item.icon} size={24} /></span>
                <span className="w-tile-name">{item.label}</span>
            </a>)}
        </div>
    </>;
}
