import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, ChevronLeft, Eye, EyeOff, Menu, MoreVertical, Plus, Search, Wallet, X } from 'lucide-react';
import { useSync } from './useSync';
import { syncConfigured } from './sync';
import { FileCard, Link, Route, Routes, useLocalState } from './ui';
import {
    Account, DEFAULT_ACCOUNTS, MonthSlice, Tx, formatMoney, isDate, monthLabel, newId, shiftMonth, todayISO, yesterdayISO, useWallet,
} from './store';
import {
    AccountChips, Amount, Bar, Btn, Card, CatPicker, Chips, ColorPicker, DateField, Donut, Ring, Empty, Field, Icon,
    IconPicker, LineChart, ScreenHead, SectionHead, TxList, accountColor, accountIcon, accountName,
    catStyle, cleanAmount, money, setAmountsHidden, suggestFor, useToast, Toast, dayLabel,
} from './lib';
import { Records, Stats, Expenses, Income, Budgets, Goals, Debts, Assets, Lists, PlannedScreen, Warranties, Loyalty, Rates, Backup, Settings, Help, More } from './screens';

type Wallet = ReturnType<typeof useWallet>;
const EXPENSE_CATS = ['أكل وشرب', 'مواصلات', 'بيت', 'شغل', 'صحة', 'ترفيه', 'ملابس', 'تانية'];
const INCOME_CATS = ['راتب', 'إعلانات', 'شغل حر', 'استثمار', 'هدية', 'تانية'];

function assetsTotal(wallet: Wallet) {
    return wallet.assets.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
}

/* ------------------------------------------------------------------ alerts */
function useAlerts(wallet: Wallet) {
    return useMemo(() => {
        const list: { text: string; tone: string }[] = [];
        const month = todayISO().slice(0, 7);
        const spent: Record<string, number> = {};
        wallet.allTx.forEach((tx) => {
            if (tx.t !== 'out' || tx.d.slice(0, 7) !== month) return;
            const key = tx.c || 'تانية';
            spent[key] = (spent[key] || 0) + (Number(tx.amt) || 0);
        });
        wallet.budgets.forEach((item) => {
            const used = spent[item.cat] || 0;
            if (item.limit > 0 && used > item.limit) list.push({ text: `عدّيت ميزانية «${item.cat}» بـ ${formatMoney(used - item.limit)}`, tone: 'red' });
        });
        wallet.goals.forEach((goal) => {
            if (Number(goal.saved) >= Number(goal.target) && Number(goal.target) > 0) list.push({ text: `هدف «${goal.title}» اكتمل 🎉`, tone: 'green' });
        });
        wallet.planned.filter((item) => !item.done).forEach((item) => {
            const days = Math.round((new Date(item.d + 'T00:00:00').getTime() - new Date(todayISO() + 'T00:00:00').getTime()) / 86400000);
            if (days >= 0 && days <= 5) list.push({ text: `دفعة «${item.title}» ${days === 0 ? 'النهاردة' : `بعد ${days} يوم`} · ${formatMoney(item.amt)}`, tone: 'gold' });
        });
        return list;
    }, [wallet.allTx, wallet.budgets, wallet.goals, wallet.planned]);
}

/* ------------------------------------------------------------------ ayah */
function AyahCard() {
    return <div className="w-ayah" aria-label="آية من سورة الكهف">
        <svg className="w-ayah-bg" viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id="ayah-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0b2b4a" />
                    <stop offset="62%" stopColor="#08203a" />
                    <stop offset="100%" stopColor="#04101e" />
                </linearGradient>
                <linearGradient id="ayah-dome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#123a5e" />
                    <stop offset="100%" stopColor="#07182b" />
                </linearGradient>
                <radialGradient id="ayah-glow" cx="50%" cy="80%" r="60%">
                    <stop offset="0%" stopColor="#f0c761" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#f0c761" stopOpacity="0" />
                </radialGradient>
            </defs>
            <rect width="240" height="150" fill="url(#ayah-sky)" />
            <rect width="240" height="150" fill="url(#ayah-glow)" />
            <g fill="#ffffff" opacity="0.5">
                <circle cx="26" cy="22" r="0.9" /><circle cx="58" cy="14" r="0.7" /><circle cx="96" cy="26" r="0.8" />
                <circle cx="150" cy="18" r="0.7" /><circle cx="196" cy="30" r="0.9" /><circle cx="214" cy="12" r="0.6" />
            </g>
            <g opacity="0.55">
                <path d="M206 20a11 11 0 1 0 0 20 13 13 0 1 1 0-20z" fill="#f0c761" opacity="0.55" />
            </g>
            <g fill="url(#ayah-dome)">
                <path d="M0 150v-26h12v-16c0-9 7-16 16-16s16 7 16 16v16h10v-34h5v34h9v-20c0-11 8-20 19-20s19 9 19 20v20h12v-40h4v40h8v-16c0-8 6-14 14-14s14 6 14 14v16h12v-28h4v28h10v-14c0-8 6-14 14-14s14 6 14 14v14h12v-22h4v22h12v26z" />
                <path d="M0 150v-14h6v-30l4-6 4 6v30h7v-18h5v18h8v-26l3-5 3 5v26h9v-12h5v12h8v-20l4-6 4 6v20h9v-10h5v10h8v-24l3-5 3 5v24h9v-14h5v14h8v-18l4-6 4 6v18h9v-8h5v8h8v-16l3-5 3 5v16h9v-12h5v12h8v-10h5v10h9v14z" opacity="0.85" />
            </g>
        </svg>
        <div className="w-ayah-frame" aria-hidden="true" />
        <div className="w-ayah-inner">
            <span className="w-ayah-bism">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</span>
            <span className="w-ayah-text">﴿وَلَولا إِذ دَخَلتَ جَنَّتَكَ قُلتَ ما شاءَ اللَّهُ لا قُوَّةَ إِلّا بِاللَّهِ ﴾ <span className="w-ayah-ref">[الكهف: ٣٩]</span></span>
            <span className="w-ayah-sadaq">صَدَقَ اللَّهُ الْعَظِيم</span>
        </div>
    </div>;
}

/* ------------------------------------------------------------------ home */
function Home({ wallet, onSearch, onAlerts, alerts }: { wallet: Wallet; onSearch: () => void; onAlerts: () => void; alerts: { text: string; tone: string }[] }) {
    const [detail, setDetail] = useState('');
    const detailAccount = wallet.accounts.filter((account) => account.id === detail)[0];
    const now = todayISO().slice(0, 7);
    const monthTx = wallet.allTx.filter((tx) => tx.d.slice(0, 7) === now);
    let spent = 0;
    let earned = 0;
    monthTx.forEach((tx) => {
        if (tx.t === 'out') spent += Number(tx.amt) || 0;
        if (tx.t === 'in') earned += Number(tx.amt) || 0;
    });
    const saved = earned - spent;

    if (detailAccount) {
        return <AccountDetail wallet={wallet} account={detailAccount} onBack={() => setDetail('')} />;
    }


    return <>
        <div className="w-hero-row">
            <AyahCard />
            <div className="w-money">
                <div className="w-money-top">
                    <span className="w-money-label">إجمالي المال</span>
                </div>
                <div className="w-money-value"><Amount value={wallet.total} /></div>
                
                <div className="w-money-foot">
                    <span>{monthTx.length} حركة الشهر ده</span>
                </div>
            </div>
        </div>

        {assetsTotal(wallet) > 0 ? <div className="w-total-strip">
            <span>الأصول <b>{money(assetsTotal(wallet))} ج.م</b></span>
            <span>الإجمالي <b>{money(wallet.total + assetsTotal(wallet))} ج.م</b></span>
        </div> : null}


        <div>
            <SectionHead title="الحسابات" action={<Link className="w-more-link" to="/accounts">عرض الكل <ChevronLeft size={13} /></Link>} />
            <div className="w-acc-grid" style={{ marginTop: 8 }}>
                {wallet.accounts.slice(0, 6).map((account) => {
                    const balance = wallet.balances[account.id] || 0;
                    return <button key={account.id} type="button" className="w-acc"
                        style={{ '--acc': accountColor(account) } as React.CSSProperties}
                        onClick={() => setDetail(account.id)}>
                        <span className="w-acc-badge" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={18} /></span>
                        <span className="w-acc-name"><span className="w-acc-dot" aria-hidden="true" />{account.name}</span>
                        <span className="w-acc-val"><Amount value={balance} /></span>
                    </button>;
                })}
                <Link to="/accounts" className="w-acc-add"><Plus size={20} /><span>حساب جديد</span></Link>
            </div>
        </div>

        <div>
            <SectionHead title="آخر الحركات" action={<Link className="w-more-link" to="/records">عرض الكل <ChevronLeft size={13} /></Link>} />
            <Card style={{ marginTop: 8, padding: '6px 12px' }}>
                {wallet.allTx.length === 0
                    ? <Empty icon="receipt" title="لسه مفيش حركات" note="سجّل أول حركة من الزرار الأخضر." />
                    : <TxList wallet={wallet} txs={wallet.allTx.slice(0, 5)} />}
            </Card>
        </div>

        <div className="w-fab-row">
            <Link to="/add" className="w-btn is-primary" style={{ maxWidth: 320 }}><Plus size={20} /> إضافة حركة جديدة</Link>
        </div>

        <div>
            <SectionHead title={`ملخص ${monthLabel(now)}`} action={<Link className="w-more-link" to="/report">التفاصيل <ChevronLeft size={13} /></Link>} />
            <Card style={{ marginTop: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <Ring size={118}
                        center={money(spent)}
                        label="مصروفات"
                        segments={[
                            { value: spent, color: '#ff6b81' },
                            { value: Math.max(earned - spent, 0), color: '#22e07a' },
                        ]} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div className="w-kv"><dt>الدخل</dt><dd style={{ color: '#7ff0b3' }}>{formatMoney(earned)}</dd></div>
                        <div className="w-kv"><dt>المصروفات</dt><dd style={{ color: '#ff9fb0' }}>{formatMoney(spent)}</dd></div>
                        <div className="w-kv"><dt>التوفير</dt><dd style={{ color: saved >= 0 ? '#7ff0b3' : '#ff9fb0' }}>{formatMoney(saved)}</dd></div>
                    </div>
                </div>
            </Card>
        </div>
    </>;
}

/* ------------------------------------------------------------------ account detail */
function AccountDetail({ wallet, account, onBack }: { wallet: Wallet; account: Account; onBack: () => void }) {
    const [editing, setEditing] = useState(false);
    const color = accountColor(account);
    const balance = wallet.balances[account.id] || 0;
    const series = useMemo(() => {
        const today = new Date(todayISO());
        const points: { date: string; value: number }[] = [];
        for (let i = 29; i >= 0; i -= 1) {
            const day = new Date(today);
            day.setDate(day.getDate() - i);
            const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
            let value = Number(account.opening) || 0;
            wallet.allTx.forEach((tx) => {
                if (tx.d > iso) return;
                const amount = Number(tx.amt) || 0;
                if (tx.t === 'in' && tx.a === account.id) value += amount;
                else if (tx.t === 'out' && tx.a === account.id) value -= amount;
                else if (tx.t === 'tr') {
                    if (tx.a === account.id) value -= amount;
                    if (tx.to === account.id) value += amount;
                }
            });
            points.push({ date: iso, value });
        }
        return points;
    }, [wallet.allTx, account]);
    const start = series[0] ? series[0].value : 0;
    const change = start === 0 ? null : Math.round(((balance - start) / Math.abs(start)) * 100);
    const txs = wallet.allTx.filter((tx) => tx.a === account.id || tx.to === account.id);

    return <>
        <ScreenHead title="تفاصيل الحساب" onBack={onBack}
            right={<button type="button" className="w-ico-btn" onClick={() => setEditing((v) => !v)} aria-label="تعديل"><MoreVertical size={18} /></button>} />
        <Card style={{ '--acc': color } as React.CSSProperties}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="w-acc-badge" style={{ width: 46, height: 46, borderRadius: 15 }} aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={22} /></span>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>{account.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>الرصيد دلوقتي</div>
                </div>
                <div style={{ textAlign: 'end' }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}><Amount value={balance} /></div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: change === null ? 'var(--muted)' : change >= 0 ? '#7ff0b3' : '#ff9fb0' }}>
                        آخر 30 يوم {change === null ? '—' : `${change > 0 ? '+' : ''}${change}٪`}
                    </div>
                </div>
            </div>
            <div style={{ marginTop: 10 }}>
                <LineChart labels={series.map((p) => p.date.slice(8))} values={series.map((p) => p.value)} color={color} height={140} />
            </div>
        </Card>

        {editing ? <AccountEditor wallet={wallet} account={account} onDone={() => setEditing(false)} /> : null}

        <div>
            <SectionHead title="حركات الحساب" />
            <Card style={{ marginTop: 8, padding: '6px 12px' }}>
                {txs.length === 0 ? <Empty icon="receipt" title="مفيش حركات على الحساب ده" />
                    : <TxList wallet={wallet} txs={txs.slice(0, 25)} />}
            </Card>
        </div>
    </>;
}

function AccountEditor({ wallet, account, onDone }: { wallet: Wallet; account: Account; onDone: () => void }) {
    const [name, setName] = useState(account.name);
    const [opening, setOpening] = useState(String(account.opening || 0));
    const [color, setColor] = useState(accountColor(account));
    const [icon, setIcon] = useState(accountIcon(account, wallet.icons));
    const [auto, setAuto] = useState(true);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState('');
    const used = wallet.allTx.some((tx) => tx.a === account.id || tx.to === account.id);

    const changeName = (value: string) => {
        setName(value);
        if (!auto) return;
        const suggestion = suggestFor(value);
        if (suggestion) { setColor(suggestion.color); setIcon(suggestion.icon); }
    };

    const save = () => {
        if (!name.trim()) { setError('اكتب اسم الحساب.'); return; }
        const value = Number(cleanAmount(opening) || '0') || 0;
        wallet.setAccounts(wallet.accounts.map((item) => (item.id === account.id
            ? { ...item, name: name.trim(), opening: value, color } : item)));
        wallet.setIcons({ ...wallet.icons, [account.id]: icon });
        onDone();
    };

    const remove = () => {
        if (used) { setError('الحساب ده فيه حركات مسجلة، مش هينفع يتحذف.'); return; }
        wallet.setAccounts(wallet.accounts.filter((item) => item.id !== account.id));
        onDone();
    };

    return <Card>
        <SectionHead title="تعديل حساب" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            <Field label="اسم الحساب" value={name} onChange={changeName} />
            <Field label="رصيد البداية" value={opening} onChange={(value) => setOpening(cleanAmount(value))} ltr />
            <IconPicker value={icon} onChange={(value) => { setIcon(value); setAuto(false); }} />
            <ColorPicker value={color} onChange={(value) => { setColor(value); setAuto(false); }} />
            {error ? <div className="w-help" style={{ color: '#ff9fb0' }}>{error}</div> : null}
            <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={save}>احفظ</Btn>
                <Btn variant="ghost" onClick={onDone}>إلغاء</Btn>
            </div>
            <Btn variant="danger" onClick={() => { if (confirmDelete) remove(); else setConfirmDelete(true); }}>
                {confirmDelete ? 'متأكد من الحذف؟' : 'حذف الحساب'}
            </Btn>
        </div>
    </Card>;
}

/* ------------------------------------------------------------------ accounts screen */
function Accounts({ wallet }: { wallet: Wallet }) {
    const [editing, setEditing] = useState('');
    const [draftName, setDraftName] = useState('');
    const [draftOpening, setDraftOpening] = useState('');
    const [draftIcon, setDraftIcon] = useState('');
    const [draftColor, setDraftColor] = useState('');
    const [newName, setNewName] = useState('');
    const [newIcon, setNewIcon] = useState('');
    const [newColor, setNewColor] = useState('');
    const [confirmDelete, setConfirmDelete] = useState('');
    const [notice, setNotice] = useState('');
    const toast = useToast();

    const used = (id: string) => wallet.allTx.some((tx) => tx.a === id || tx.to === id);

    const startEdit = (account: Account) => {
        setEditing(account.id);
        setDraftName(account.name);
        setDraftOpening(String(account.opening || ''));
        setDraftIcon(accountIcon(account, wallet.icons));
        setDraftColor(accountColor(account));
    };

    const saveEdit = () => {
        if (!draftName.trim()) { toast.show('اكتب اسم الحساب.'); return; }
        const opening = Number(cleanAmount(draftOpening) || '0') || 0;
        wallet.setAccounts(wallet.accounts.map((account) => account.id === editing
            ? { ...account, name: draftName.trim(), opening, color: draftColor || accountColor(account) } : account));
        if (draftIcon) wallet.setIcons({ ...wallet.icons, [editing]: draftIcon });
        setEditing('');
        toast.show('اتحفظ التعديل.');
    };

    const addAccount = () => {
        if (!newName.trim()) { toast.show('اكتب اسم الحساب الجديد.'); return; }
        const id = newId('acc');
        const suggestion = suggestFor(newName);
        const color = newColor || (suggestion ? suggestion.color : '');
        const icon = newIcon || (suggestion ? suggestion.icon : '');
        wallet.setAccounts(wallet.accounts.concat([{ id, name: newName.trim(), opening: 0, ...(color ? { color } : {}) }]));
        if (icon) wallet.setIcons({ ...wallet.icons, [id]: icon });
        setNewName(''); setNewIcon(''); setNewColor('');
        toast.show('اتضاف الحساب.');
    };

    const removeAccount = (account: Account) => {
        if (used(account.id)) { toast.show(`«${account.name}» فيه حركات، مش هينفع يتحذف.`); return; }
        wallet.setAccounts(wallet.accounts.filter((item) => item.id !== account.id));
        setConfirmDelete('');
        toast.show('اتحذف الحساب.');
    };

    const editingAccount = wallet.accounts.filter((a) => a.id === editing)[0];

    return <>
        <ScreenHead title="الحسابات" icon="wallet" onBack={() => { window.location.hash = '/'; }} />
        <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>إجمالي كل الحسابات</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}><Amount value={wallet.total} /></div>
                </div>
                <span style={{ width: 48, height: 48, borderRadius: 16, display: 'grid', placeItems: 'center', background: 'rgba(34,224,122,.12)', border: '1px solid rgba(34,224,122,.3)', color: 'var(--green)' }}>
                    <Icon name="wallet" size={22} />
                </span>
            </div>
        </Card>

        <div className="w-acc-grid">
            {wallet.accounts.map((account) => <div key={account.id} className="w-acc" style={{ '--acc': accountColor(account) } as React.CSSProperties}>
                <span className="w-acc-badge" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={18} /></span>
                <span className="w-acc-name"><span className="w-acc-dot" aria-hidden="true" />{account.name}</span>
                <span className="w-acc-val"><Amount value={wallet.balances[account.id] || 0} /></span>
                <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="w-pill is-blue" onClick={() => startEdit(account)}>تعديل</button>
                    <button type="button" className="w-pill is-pink"
                        onClick={() => { if (confirmDelete === account.id) removeAccount(account); else setConfirmDelete(account.id); }}>
                        {confirmDelete === account.id ? 'متأكد؟' : 'حذف'}
                    </button>
                </div>
            </div>)}
            <button type="button" className="w-acc-add" onClick={() => {
                const node = document.getElementById('w-add-account');
                if (node) node.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}><Plus size={20} /><span>حساب جديد</span></button>
        </div>

        {editingAccount ? <Card>
            <SectionHead title={`تعديل «${editingAccount.name}»`} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم الحساب" value={draftName} onChange={(value) => {
                    setDraftName(value);
                    const suggestion = suggestFor(value);
                    if (suggestion && !draftIcon && !draftColor) { setDraftIcon(suggestion.icon); setDraftColor(suggestion.color); }
                }} />
                <Field label="الرصيد اللي فيه دلوقتي" value={draftOpening} onChange={(value) => setDraftOpening(cleanAmount(value))} ltr />
                <IconPicker value={draftIcon} onChange={setDraftIcon} />
                <ColorPicker value={draftColor} onChange={setDraftColor} />
                <div style={{ display: 'flex', gap: 8 }}>
                    <Btn onClick={saveEdit}>احفظ</Btn>
                    <Btn variant="ghost" onClick={() => setEditing('')}>إلغاء</Btn>
                </div>
            </div>
        </Card> : null}

        <Card>
            <div id="w-add-account" />
            <SectionHead title="أضف حساب" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                <Field label="اسم الحساب الجديد" value={newName} onChange={setNewName} placeholder="مثال: محفظة فودافون" />
                <IconPicker value={newIcon || (suggestFor(newName) ? suggestFor(newName)!.icon : '')} onChange={setNewIcon} />
                <ColorPicker value={newColor || (suggestFor(newName) ? suggestFor(newName)!.color : '')} onChange={setNewColor} />
                <Btn variant="ghost" onClick={addAccount}><Plus size={17} /> أضف الحساب</Btn>
            </div>
        </Card>
        <Toast text={notice || toast.text} />
    </>;
}

/* ------------------------------------------------------------------ add screen */
function AddScreen({ wallet }: { wallet: Wallet }) {
    const first = wallet.accounts[0] ? wallet.accounts[0].id : '';
    const second = wallet.accounts[1] ? wallet.accounts[1].id : first;
    const [kind, setKind] = useState<'out' | 'in' | 'tr'>('out');
    const [amount, setAmount] = useState('');
    const [account, setAccount] = useState(first);
    const [target, setTarget] = useState(second);
    const [category, setCategory] = useState('');
    const [note, setNote] = useState('');
    const [date, setDate] = useState(todayISO());
    const [showDate, setShowDate] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState('');

    useEffect(() => { if (!account && first) setAccount(first); }, [first]);
    useEffect(() => { if (!target && second) setTarget(second); }, [second]);

    const cats = kind === 'in' ? INCOME_CATS : EXPENSE_CATS;

    const save = () => {
        const value = Number(amount);
        if (!value || value <= 0) { setSaved(''); setError('اكتب المبلغ الأول.'); return; }
        if (!isDate(date)) { setSaved(''); setError('التاريخ مش مظبوط.'); return; }
        if (!account) { setSaved(''); setError('اختار الحساب.'); return; }
        if (kind === 'tr' && (!target || target === account)) { setSaved(''); setError('التحويل محتاج حسابين مختلفين.'); return; }
        if (kind !== 'tr' && !category) { setSaved(''); setError('اختار الفئة.'); return; }
        const tx: Tx = { id: newId('tx'), d: date, t: kind, amt: value, a: account };
        if (kind === 'tr') tx.to = target;
        if (kind !== 'tr') tx.c = category;
        if (note.trim()) tx.n = note.trim();
        wallet.addTx(tx);
        setError('');
        setSaved(`اتسجل ${kind === 'tr' ? 'تحويل' : (category || 'حركة')} بـ ${formatMoney(value)} ${dayLabel(date)}.`);
        setAmount('');
        setNote('');
        setCategory('');
    };

    return <>
        <ScreenHead title="إضافة حركة" icon="plus" onBack={() => { window.location.hash = '/'; }} />
        <Chips
            options={[{ value: 'out', label: 'مصروف' }, { value: 'in', label: 'دخل' }, { value: 'tr', label: 'تحويل' }]}
            value={kind}
            onChange={(value) => { setKind(value as any); setCategory(''); setError(''); setSaved(''); }}
        />

        <Card>
            <div className="w-field">
                <span className="w-field-label">المبلغ بالجنيه</span>
                <input className="w-input w-amount-input" dir="ltr" inputMode="decimal" autoComplete="off" placeholder="0"
                    value={amount} onChange={(event) => { setAmount(cleanAmount(event.target.value)); setSaved(''); }}
                    onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); save(); } }} />
            </div>
        </Card>

        {kind === 'tr' ? <>
            <Card>
                <SectionHead title="من حساب" />
                <div style={{ marginTop: 10 }}><AccountChips wallet={wallet} value={account} onChange={setAccount} /></div>
            </Card>
            <Card>
                <SectionHead title="إلى حساب" />
                <div style={{ marginTop: 10 }}><AccountChips wallet={wallet} value={target} onChange={setTarget} /></div>
            </Card>
        </> : <>
            <Card>
                <SectionHead title="الحساب" />
                <div style={{ marginTop: 10 }}><AccountChips wallet={wallet} value={account} onChange={setAccount} /></div>
            </Card>
            <Card>
                <SectionHead title="الفئة" />
                <div style={{ marginTop: 10 }}>
                    <CatPicker options={cats} value={category} onChange={(value) => { setCategory(value); setSaved(''); }} />
                </div>
            </Card>
        </>}

        <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Field label="ملاحظة (اختياري)" value={note} onChange={setNote} placeholder="مثال: غدا مع الشغل" />
                <div className="w-seg">
                    <button type="button" className={`w-seg-item${date === todayISO() ? ' is-on' : ''}`} onClick={() => setDate(todayISO())}>النهاردة</button>
                    <button type="button" className={`w-seg-item${date === yesterdayISO() ? ' is-on' : ''}`} onClick={() => setDate(yesterdayISO())}>امبارح</button>
                    <button type="button" className={`w-seg-item${date !== todayISO() && date !== yesterdayISO() ? ' is-on' : ''}`} onClick={() => setShowDate((v) => !v)}>تاريخ تاني</button>
                </div>
                {showDate ? <DateField label="التاريخ" value={date} onChange={setDate} /> : null}
            </div>
        </Card>

        {error ? <div className="w-total-strip" style={{ borderColor: 'rgba(255,107,129,.4)', background: 'rgba(255,107,129,.1)', color: '#ffc2cc' }}>{error}</div> : null}
        {saved ? <div className="w-total-strip">{saved}</div> : null}

        <Btn onClick={save}><Plus size={19} /> {kind === 'tr' ? 'سجّل التحويل' : kind === 'in' ? 'سجّل الدخل' : 'سجّل المصروف'}</Btn>
    </>;
}

/* ------------------------------------------------------------------ nav / drawer / search */
const NAV = [
    { to: '/', label: 'الرئيسية', icon: 'home' },
    { to: '/records', label: 'الحركات', icon: 'receipt' },
    { to: '/add', label: '', icon: 'plus' },
    { to: '/report', label: 'التقارير', icon: 'chart' },
    { to: '/more', label: 'المزيد', icon: 'layers' },
];

function NavBar({ path }: { path: string }) {
    return <nav className="w-nav" dir="rtl">
        <div className="w-nav-inner">
            {NAV.map((item) => item.to === '/add'
                ? <button key={item.to} type="button" className="w-nav-fab" aria-label="إضافة حركة"
                    onClick={() => { window.location.hash = '/add'; }}><Plus size={26} /></button>
                : <button key={item.to} type="button"
                    className={`w-nav-item${path === item.to ? ' is-on' : ''}`}
                    onClick={() => { window.location.hash = item.to; }}>
                    <Icon name={item.icon} size={22} />
                    <span>{item.label}</span>
                </button>)}
        </div>
    </nav>;
}

const MENU = [
    { to: '/', label: 'الرئيسية', icon: 'home' },
    { to: '/records', label: 'الحركات', icon: 'receipt' },
    { to: '/expenses', label: 'المصروفات', icon: 'cart' },
    { to: '/income', label: 'الإيرادات', icon: 'trend' },
    { to: '/report', label: 'التقارير الشهرية', icon: 'chart' },
    { to: '/accounts', label: 'الحسابات', icon: 'wallet' },
    { to: '/budgets', label: 'الميزانيات', icon: 'pie' },
    { to: '/goals', label: 'الأهداف والمدخرات', icon: 'target' },
    { to: '/debts', label: 'الديون', icon: 'handshake' },
    { to: '/assets', label: 'الأصول', icon: 'package' },
    { to: '/lists', label: 'قوائم المشتريات', icon: 'cart' },
    { to: '/planned', label: 'المدفوعات المخططة', icon: 'calendar' },
    { to: '/warranties', label: 'الضمانات', icon: 'shield' },
    { to: '/loyalty', label: 'كروت الولاء', icon: 'card' },
    { to: '/rates', label: 'أسعار العملات', icon: 'exchange' },
    { to: '/backup', label: 'النسخة الاحتياطية', icon: 'save' },
    { to: '/settings', label: 'الإعدادات', icon: 'gear' },
    { to: '/help', label: 'مساعدة', icon: 'help' },
];

function Drawer({ open, onClose, path, hidden, onToggleHidden }: { open: boolean; onClose: () => void; path: string; hidden: boolean; onToggleHidden: () => void }) {
    if (!open) return null;
    return createPortal(<div className="w-layer" dir="rtl" lang="ar">
        <button type="button" className="w-scrim" aria-label="اقفل القايمة" onClick={onClose} />
        <aside className="w-drawer" role="dialog" aria-modal="true" aria-label="القايمة">
            <div className="w-drawer-head">
                <span className="w-avatar" aria-hidden="true">A</span>
                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.3 }}>
                    <strong style={{ fontSize: 14 }}>Abu Ammar</strong>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>My Wallet</span>
                </div>
            </div>
            <div className="w-drawer-nav">
                {MENU.map((item) => <button key={item.to} type="button"
                    className={`w-drawer-item${path === item.to ? ' is-on' : ''}`}
                    onClick={() => { onClose(); window.location.hash = item.to; }}>
                    <span className="w-di" aria-hidden="true"><Icon name={item.icon} size={17} /></span>{item.label}
                </button>)}
                <button type="button" className="w-drawer-item" onClick={onToggleHidden}>
                    <span className="w-di" aria-hidden="true"><Icon name="eye" size={17} /></span>
                    {hidden ? 'إظهار المبالغ' : 'إخفاء المبالغ'}
                </button>
            </div>
        </aside>
    </div>, document.body);
}

function SearchSheet({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
    const [query, setQuery] = useState('');
    const needle = query.trim().toLowerCase();
    const accounts = needle ? wallet.accounts.filter((a) => a.name.toLowerCase().indexOf(needle) !== -1) : [];
    const txs = needle ? wallet.allTx.filter((tx) => {
        const hay = [tx.n || '', tx.c || '', accountName(wallet, tx.a), tx.t === 'tr' ? accountName(wallet, tx.to) : '', String(tx.amt)]
            .join(' ').toLowerCase();
        return hay.indexOf(needle) !== -1;
    }).slice(0, 20) : [];
    return createPortal(<div className="w-sheet-layer" dir="rtl" lang="ar">
        <button type="button" className="w-scrim" aria-label="اقفل" onClick={onClose} />
        <div className="w-sheet">
            <div className="w-sheet-grab" />
            <div className="w-search-box">
                <Search size={18} />
                <input autoFocus placeholder="دوّر على حركة أو حساب…" value={query} onChange={(event) => setQuery(event.target.value)} />
                {query ? <button type="button" className="w-eye" onClick={() => setQuery('')} aria-label="امسح"><X size={16} /></button> : null}
            </div>
            {needle ? <>
                {accounts.length > 0 ? <div>
                    <SectionHead title="حسابات" />
                    <div className="w-acc-grid" style={{ marginTop: 8 }}>
                        {accounts.map((account) => <button key={account.id} type="button" className="w-acc"
                            style={{ '--acc': accountColor(account) } as React.CSSProperties}
                            onClick={() => { onClose(); window.location.hash = '/accounts'; }}>
                            <span className="w-acc-badge" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={18} /></span>
                            <span className="w-acc-name">{account.name}</span>
                            <span className="w-acc-val"><Amount value={wallet.balances[account.id] || 0} /></span>
                        </button>)}
                    </div>
                </div> : null}
                <div>
                    <SectionHead title={`حركات (${txs.length})`} />
                    <Card style={{ marginTop: 8, padding: '6px 12px' }}>
                        {txs.length === 0 ? <Empty icon="search" title="مفيش نتايج" note="جرّب كلمة تانية." />
                            : <TxList wallet={wallet} txs={txs} />}
                    </Card>
                </div>
            </> : <div className="w-help">اكتب اسم حساب أو فئة أو مبلغ، وهتلاقي كل حاجة هنا.</div>}
        </div>
    </div>, document.body);
}

function AlertsSheet({ alerts, onClose }: { alerts: { text: string; tone: string }[]; onClose: () => void }) {
    return createPortal(<div className="w-sheet-layer" dir="rtl" lang="ar">
        <button type="button" className="w-scrim" aria-label="اقفل" onClick={onClose} />
        <div className="w-sheet">
            <div className="w-sheet-grab" />
            <SectionHead title="التنبيهات" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {alerts.length === 0 ? <Empty icon="bell" title="مفيش تنبيهات" /> : alerts.map((item, index) => (
                    <div key={index} className="w-list-line">
                        <span className="t">{item.text}</span>
                        <span className={`w-pill is-${item.tone === 'red' ? 'pink' : item.tone === 'gold' ? 'gold' : 'green'}`}>تنبيه</span>
                    </div>
                ))}
            </div>
        </div>
    </div>, document.body);
}

/* ------------------------------------------------------------------ splash */
function Splash() {
    return <div className="w-splash">
        <img className="w-splash-ico" src="./icon-192.png" alt="My Wallet" />
        <strong>My Wallet</strong>
        <span>إدارة مالية شخصية متكاملة</span>
    </div>;
}

/* ------------------------------------------------------------------ app */
export function App() {
    const wallet = useWallet();
    const [menu, setMenu] = useState(false);
    const [search, setSearch] = useState(false);
    const [alertsOpen, setAlertsOpen] = useState(false);
    const [hidden, setHidden] = useLocalState<boolean>('w1.hide', false);
    const [path, setPath] = useState(() => window.location.hash.replace(/^#/, '') || '/');
    const payload = wallet.ready ? wallet.exportData() : null;
    const sync = useSync(wallet.ready, payload, wallet.restoreData);
    const alerts = useAlerts(wallet);
    const [splash, setSplash] = useState(true);
    setAmountsHidden(!!hidden);

    useEffect(() => {
        const timer = setTimeout(() => setSplash(false), 550);
        return () => clearTimeout(timer);
    }, []);
    useEffect(() => {
        if (wallet.ready) setSplash(false);
    }, [wallet.ready]);

    useEffect(() => {
        const onHash = () => { setPath(window.location.hash.replace(/^#/, '') || '/'); window.scrollTo({ top: 0 }); };
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    const go = (to: string) => { window.location.hash = to; };

    return <FileCard lang="ar" dir="rtl">
        {splash ? <Splash /> : null}
        {wallet.months.map((month) => <MonthSlice key={month} month={month} list={wallet.byMonth[month]} onHydrate={wallet.hydrateMonth} />)}
        <div className="w-app" key={hidden ? 'hidden' : 'shown'}>
            {path === '/' ? <div className="w-top">
                <div className="w-brand">
                    <span className="w-brand-ico" aria-hidden="true"><Wallet size={22} /></span>
                    <span className="w-brand-text"><strong>My Wallet</strong><span>محفظتي المالية</span></span>
                </div>
                <div className="w-top-actions">
                    <button type="button" className="w-ico-btn" aria-label="بحث" onClick={() => setSearch(true)}><Search size={18} /></button>
                    {alerts.length > 0 ? <button type="button" className="w-ico-btn" aria-label="تنبيهات" onClick={() => setAlertsOpen(true)}>
                        <Bell size={18} /><span className="w-dot-alert" />
                    </button> : null}
                    <button type="button" className="w-ico-btn" aria-label="القايمة" onClick={() => setMenu(true)}><Menu size={18} /></button>
                </div>
            </div> : null}

            {wallet.ready
                ? <Routes>
                    <Route path="/" element={<Home wallet={wallet} onSearch={() => setSearch(true)} onAlerts={() => setAlertsOpen(true)} alerts={alerts} />} />
                    <Route path="/add" element={<AddScreen wallet={wallet} />} />
                    <Route path="/records" element={<Records wallet={wallet} />} />
                    <Route path="/expenses" element={<Expenses wallet={wallet} />} />
                    <Route path="/income" element={<Income wallet={wallet} />} />
                    <Route path="/report" element={<Stats wallet={wallet} />} />
                    <Route path="/accounts" element={<Accounts wallet={wallet} />} />
                    <Route path="/budgets" element={<Budgets wallet={wallet} />} />
                    <Route path="/planned" element={<PlannedScreen wallet={wallet} />} />
                    <Route path="/goals" element={<Goals wallet={wallet} />} />
                    <Route path="/debts" element={<Debts wallet={wallet} />} />
                    <Route path="/assets" element={<Assets wallet={wallet} />} />
                    <Route path="/lists" element={<Lists wallet={wallet} />} />
                    <Route path="/warranties" element={<Warranties wallet={wallet} />} />
                    <Route path="/loyalty" element={<Loyalty wallet={wallet} />} />
                    <Route path="/rates" element={<Rates wallet={wallet} />} />
                    <Route path="/backup" element={<Backup wallet={wallet} />} />
                    <Route path="/settings" element={<Settings wallet={wallet} sync={sync} />} />
                    <Route path="/more" element={<More />} />
                    <Route path="/help" element={<Help />} />
                </Routes>
                : <Card><div className="w-help">بجيب بياناتك…</div></Card>}
        </div>
        <NavBar path={path} />
        <Drawer open={menu} onClose={() => setMenu(false)} path={path} hidden={!!hidden} onToggleHidden={() => setHidden(!hidden)} />
        {search ? <SearchSheet wallet={wallet} onClose={() => setSearch(false)} /> : null}
        {alertsOpen ? <AlertsSheet alerts={alerts} onClose={() => setAlertsOpen(false)} /> : null}
    </FileCard>;
}
