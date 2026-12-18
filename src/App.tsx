import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSync } from './useSync';
import { syncConfigured } from './sync';
import {
    Callout, Caption, Closing, CopyButton, Facts, FileButton, FileCard, Group,
    Link, Paragraph, Row, Rows, Route, Routes, TextField, useLocalState,
} from './ui';
import {
    Account, DEFAULT_ACCOUNTS, MonthSlice, Planned, Tx, formatDay, formatMoney, isDate, monthLabel, newId, shiftMonth, todayISO, useWallet, yesterdayISO,
} from './store';

const EXPENSE_CATS = ['أكل وشرب', 'مواصلات', 'بيت', 'شغل', 'صحة', 'ترفيه', 'ملابس', 'تانية'];
const INCOME_CATS = ['راتب', 'إعلانات', 'شغل حر', 'استثمار', 'هدية', 'تانية'];

type Kind = 'out' | 'in' | 'tr';
type Wallet = ReturnType<typeof useWallet>;

function cleanAmount(raw: string) {
    const arabic = '٠١٢٣٤٥٦٧٨٩';
    const latin = raw.replace(/[٠-٩]/g, (digit) => String(arabic.indexOf(digit)));
    const stripped = latin.replace(/[^\d.]/g, '');
    const parts = stripped.split('.');
    if (parts.length === 1) return parts[0];
    return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

let AMOUNTS_HIDDEN = false;

function setAmountsHidden(hidden: boolean) {
    AMOUNTS_HIDDEN = hidden;
}

function money(value: number) {
    if (AMOUNTS_HIDDEN) return '••••';
    const safe = Number.isFinite(value) ? value : 0;
    return safe.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function Amount({ value, sign }: { value: number; sign?: string }) {
    return <>{sign ? <span className="w-sign">{sign}</span> : null}<bdi dir="ltr">{money(value)}</bdi> ج.م</>;
}

function accountName(wallet: Wallet, id?: string) {
    const found = wallet.accounts.filter((account) => account.id === id)[0];
    return found ? found.name : 'حساب محذوف';
}

function dayLabel(date: string) {
    if (date === todayISO()) return 'النهاردة';
    if (date === yesterdayISO()) return 'امبارح';
    return formatDay(date);
}

const CAT_STYLE: Record<string, { icon: string; color: string }> = {
    'أكل وشرب': { icon: 'dot', color: '#fb923c' },
    'مواصلات': { icon: 'car', color: '#38bdf8' },
    'بيت': { icon: 'home', color: '#a78bfa' },
    'شغل': { icon: 'briefcase', color: '#4ade80' },
    'صحة': { icon: 'pill', color: '#f472b6' },
    'ترفيه': { icon: 'film', color: '#facc15' },
    'ملابس': { icon: 'shirt', color: '#22d3ee' },
    'تانية': { icon: 'dot', color: '#94a3b8' },
    'راتب': { icon: 'bag', color: '#4ade80' },
    'إعلانات': { icon: 'megaphone', color: '#fb923c' },
    'شغل حر': { icon: 'tools', color: '#38bdf8' },
    'استثمار': { icon: 'chart', color: '#a78bfa' },
    'هدية': { icon: 'gift', color: '#f472b6' },
};

const FALLBACK_COLORS = ['#fb923c', '#38bdf8', '#a78bfa', '#4ade80', '#f472b6', '#facc15', '#22d3ee', '#94a3b8'];

function hashOf(text: string) {
    let sum = 0;
    for (let i = 0; i < text.length; i += 1) sum = (sum * 31 + text.charCodeAt(i)) % 9973;
    return sum;
}

function catStyle(name?: string) {
    const key = name || 'تانية';
    const found = CAT_STYLE[key];
    if (found) return found;
    return { icon: 'dot', color: FALLBACK_COLORS[hashOf(key) % FALLBACK_COLORS.length] };
}

const ACCOUNT_COLORS: Record<string, string> = {
    cash: '#22c55e',
    card: '#38bdf8',
    invest: '#a78bfa',
    'ads-center': '#fbbf24',
    'ads-lala': '#f472b6',
    fawry: '#22d3ee',
};

const PALETTE = [
    '#22c55e', '#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#22d3ee',
    '#fb923c', '#f87171', '#94a3b8', '#84cc16', '#e60000', '#00a651',
    '#ff7900', '#6f2c91', '#0ea5e9', '#0b3d91', '#00b3a4', '#f0b90b',
];

const WALLET_PRESETS: { keys: string[]; color: string; icon: string }[] = [
    { keys: ['فودافون', 'vodafone'], color: '#e60000', icon: 'signal' },
    { keys: ['اتصالات', 'etisalat'], color: '#00a651', icon: 'dish' },
    { keys: ['اورنج', 'أورنج', 'orange'], color: '#ff7900', icon: 'phone' },
    { keys: ['انستاباي', 'إنستاباي', 'instapay'], color: '#00b3a4', icon: 'bolt' },
    { keys: ['cib'], color: '#0b3d91', icon: 'bank' },
    { keys: ['وي', 'we pay', 'wepay'], color: '#6f2c91', icon: 'globe' },
    { keys: ['فوري', 'fawry'], color: '#22d3ee', icon: 'store' },
    { keys: ['بينانس', 'binance', 'كريبتو'], color: '#f0b90b', icon: 'coin' },
    { keys: ['باي بال', 'paypal'], color: '#0ea5e9', icon: 'globe' },
    { keys: ['بنك', 'bank'], color: '#0b3d91', icon: 'bank' },
    { keys: ['محفظة', 'wallet'], color: '#fb923c', icon: 'phone' },
    { keys: ['كاش', 'نقدي'], color: '#22c55e', icon: 'cash' },
    { keys: ['كارت', 'فيزا', 'visa', 'ماستر'], color: '#38bdf8', icon: 'card' },
    { keys: ['استثمار', 'بورصة', 'أسهم'], color: '#a78bfa', icon: 'chart' },
    { keys: ['اعلانات', 'إعلانات'], color: '#fbbf24', icon: 'megaphone' },
];


const ICON_PATHS: Record<string, string> = {
    cash: 'M3 7h18v10H3z|M6 10v4|M18 10v4|M12 12m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0',
    card: 'M3 6h18v12H3z|M3 10h18|M6 15h4',
    bank: 'M3 10l9-6 9 6|M5 10v9|M19 10v9|M9 19v-5|M15 19v-5|M3 19h18',
    phone: 'M8 3h8v18H8z|M11 18h2',
    signal: 'M4 19v-4|M9 19v-7|M14 19v-10|M19 19v-13',
    dish: 'M12 20v-6|M6 10a8 8 0 0 1 12 0|M9 12.5a4.5 4.5 0 0 1 6 0|M12 14h.01',
    globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18|M3 12h18|M12 3a14 14 0 0 1 0 18|M12 3a14 14 0 0 0 0 18',
    bolt: 'M13 3l-7 10h5l-1 8 7-10h-5z',
    store: 'M4 10h16v9H4z|M4 10l2-5h12l2 5|M9 19v-5h6v5',
    chart: 'M4 20.5V4|M4 20.5h16|F:M4.2 14.8h3.2v5.2H4.2z|F:M9.6 10.8h3.2v9.2H9.6z|F:M15 17.6h3.2v2.4H15z|M14.6 8.6l4.4-4.4|M19 4.2h-3.6|M19 4.2v3.6',
    megaphone: 'M4 10v4h3l9 4V6L7 10z|M16 9a4 4 0 0 1 0 6',
    coin: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18|M9.5 12h5|M12 8.5v7',
    bag: 'M12 7c3.3 0 6 3 6 6.4C18 17 15.3 20 12 20s-6-3-6-6.6C6 10 8.7 7 12 7z|M9.6 3h4.8l-1 4h-2.8z',
    cart: 'M3 4h2l2.5 11h10L20 7H6|M9.5 19.5h.01|M17 19.5h.01',
    car: 'M4 16v-4l2-5h12l2 5v4|M4 16h16|M8 16.5h.01|M16 16.5h.01',
    home: 'M3 11l9-7 9 7|M6 10v10h12V10',
    plane: 'M3 12l18-8-7 19-3-9z',
    gift: 'M4 10h16v10H4z|M2 10h20|M12 10v10|M12 10C9 9 7 7.5 7 6a2 2 0 0 1 5 0c0 1.5-2 3-2 4',
    briefcase: 'M3 8h18v11H3z|M9 8V6h6v2|M3 13h18',
    wallet: 'M3 9a3 3 0 0 1 3-3h10a4 4 0 0 1 4 4v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z|M3 9.5h9|M21 11h-3.5a2 2 0 0 0 0 4H21',
    pill: 'M4.6 14.4l6-6a4 4 0 1 1 5.6 5.6l-6 6a4 4 0 1 1-5.6-5.6z|M8 11l5 5',
    film: 'M3 5h18v14H3z|M7 5v14|M17 5v14|M3 9h4|M3 15h4|M17 9h4|M17 15h4',
    shirt: 'M8 4l4 2 4-2 3 3-2 2v9H7v-9L5 7z',
    tools: 'M14 6a3 3 0 1 0 4 4l-9 9-2-2 9-9a3 3 0 0 0-2-2z',
    dot: 'M12 12h.01',
    plus: 'M12 5v14|M5 12h14',
    list: 'M4 7h16|M4 12h16|M4 17h10',
    grid: 'M4 4h6v6H4z|M14 4h6v6h-6z|M4 14h6v6H4z|M14 14h6v6h-6z',
    sliders: 'M4 8h10|M18 8h2|M4 16h4|M12 16h8|M15 5v6|M9 13v6',
    calendar: 'M4 6h16v14H4z|M4 10h16|M8 4v4|M16 4v4',
    target: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18|M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
    gem: 'M6 4h12l3 6-9 10L3 10z',
    shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
    exchange: 'M4 8h12l-3-3|M20 16H8l3 3',
    save: 'M5 4h11l3 3v13H5z|M8 4v6h7V4|M8 17h8',
    eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z|M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
    gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6|M12 3v2|M12 19v2|M4 12H2|M22 12h-2|M6 6l1.5 1.5|M16.5 16.5L18 18|M18 6l-1.5 1.5|M7.5 16.5L6 18',
    help: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18|M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7|M12 17h.01',
    coins: 'M12 7a9 9 0 1 0 0 12a9 9 0 1 0 0-12|M9.5 13h5|M12 9.5v7',
};

const EMOJI_TO_ICON: Record<string, string> = {
    '💵': 'cash',
    '💳': 'card',
    '🏦': 'bank',
    '📱': 'phone',
    '📶': 'signal',
    '📡': 'dish',
    '🌐': 'globe',
    '⚡': 'bolt',
    '🏪': 'store',
    '📈': 'chart',
    '📣': 'megaphone',
    '🪙': 'coin',
    '💰': 'bag',
    '🛒': 'cart',
    '🚗': 'car',
    '🏠': 'home',
    '✈️': 'plane',
    '🎁': 'gift',
    '💼': 'briefcase',
    '👛': 'wallet',
    '🟠': 'phone',
    '💠': 'globe',
    '🍽': 'dot',
    '💊': 'pill',
    '🎬': 'film',
    '👕': 'shirt',
    '🧰': 'tools',
    '•': 'dot',
    '⇄': 'dot',
};

function iconKey(value?: string) {
    if (!value) return 'wallet';
    if (ICON_PATHS[value]) return value;
    return EMOJI_TO_ICON[value] || 'wallet';
}

function Icon({ name, size = 18, weight = 1.7 }: { name?: string; size?: number; weight?: number }) {
    const paths = (ICON_PATHS[iconKey(name)] || ICON_PATHS.wallet).split('|');
    return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {paths.map((d, i) => d.startsWith('F:')
            ? <path key={i} d={d.slice(2)} fill="currentColor" stroke="none" />
            : <path key={i} d={d} />)}
    </svg>;
}

const ICON_CHOICES = ['cash', 'card', 'bank', 'phone', 'signal', 'dish', 'globe', 'bolt', 'store', 'chart', 'megaphone', 'coin', 'bag', 'cart', 'car', 'home', 'plane', 'gift', 'briefcase', 'wallet'];

const DEFAULT_ICONS: Record<string, string> = {
    cash: 'cash', card: 'card', invest: 'chart', 'ads-center': 'megaphone', 'ads-lala': 'megaphone', fawry: 'exchange',
};

function suggestFor(name: string) {
    const text = (name || '').trim().toLowerCase();
    if (!text) return null;
    for (let i = 0; i < WALLET_PRESETS.length; i += 1) {
        const preset = WALLET_PRESETS[i];
        if (preset.keys.some((key) => text.indexOf(key) !== -1)) return preset;
    }
    return null;
}

function accountIcon(account: Account, icons?: Record<string, string>) {
    if (icons && icons[account.id]) return icons[account.id];
    const suggestion = suggestFor(account.name);
    if (suggestion) return suggestion.icon;
    return DEFAULT_ICONS[account.id] || 'wallet';
}

function accountColor(account: Account) {
    if (account.color) return account.color;
    return ACCOUNT_COLORS[account.id] || FALLBACK_COLORS[hashOf(account.id) % FALLBACK_COLORS.length];
}

function ColorPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return <div className="w-field">
        <span className="w-field-label">لون الحساب</span>
        <div className="w-swatches">
            {PALETTE.map((item) => <button
                key={item}
                type="button"
                className="w-swatch"
                aria-label={`لون ${item}`}
                aria-pressed={value === item}
                style={{ background: item }}
                onClick={() => onChange(item)}
            />)}
        </div>
    </div>;
}

function IconPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return <div className="w-field">
        <span className="w-field-label">أيقونة الحساب</span>
        <div className="w-icon-grid">
            {ICON_CHOICES.map((item) => <button
                key={item}
                type="button"
                className="w-icon-btn"
                aria-label="أيقونة"
                aria-pressed={value === item}
                onClick={() => onChange(item)}
            ><Icon name={item} size={19} /></button>)}
        </div>
    </div>;
}

function Chips({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
    return <div className="w-chips">
        {options.map((option) => <FileButton
            key={option.value}
            variant="secondary"
            compact
            selected={value === option.value}
            onClick={() => onChange(option.value)}
        >{option.label}</FileButton>)}
    </div>;
}

function AccountChips({ wallet, value, onChange }: { wallet: Wallet; value: string; onChange: (value: string) => void }) {
    return <div className="w-chips">
        {wallet.accounts.map((account) => <span className="w-acc-chip" key={account.id} style={{ '--acc': accountColor(account) } as React.CSSProperties}>
            <FileButton
                variant="secondary"
                compact
                selected={value === account.id}
                onClick={() => onChange(account.id)}
            ><span className="w-acc-dot" aria-hidden="true" />{account.name}</FileButton>
        </span>)}
    </div>;
}

function TxRow({ wallet, tx, manage }: { wallet: Wallet; tx: Tx; manage?: boolean }) {
    const [confirming, setConfirming] = useState(false);
    const title = tx.t === 'tr' ? 'تحويل' : (tx.c || (tx.t === 'in' ? 'دخل' : 'مصروف'));
    const detail = tx.t === 'tr'
        ? `من ${accountName(wallet, tx.a)} إلى ${accountName(wallet, tx.to)}`
        : accountName(wallet, tx.a);
    const dot = tx.t === 'in' ? 'w-dot is-in' : tx.t === 'tr' ? 'w-dot is-tr' : 'w-dot';
    const look = tx.t === 'tr' ? { icon: '⇄', color: '#94a3b8' } : catStyle(tx.c);
    return <div className="w-row">
        <span className={dot} style={{ '--cat': look.color } as React.CSSProperties} aria-hidden="true"><Icon name={look.icon} /></span>
        <span className="w-row-text">
            <span className="w-row-title" style={{ color: look.color }}>{title}</span>
            <span className="w-row-detail">{detail} · {dayLabel(tx.d)}{tx.n ? ` · ${tx.n}` : ''}</span>
        </span>
        <span className={tx.t === 'in' ? 'w-amount is-in' : 'w-amount'} style={tx.t === 'in' ? undefined : { color: look.color }}>
            <Amount value={tx.amt} sign={tx.t === 'in' ? '+' : tx.t === 'out' ? '−' : ''} />
        </span>
        {manage ? <FileButton variant="ghost" compact onClick={() => {
            if (confirming) { wallet.deleteTx(tx.id); setConfirming(false); } else setConfirming(true);
        }}>{confirming ? 'متأكد؟' : 'حذف'}</FileButton> : null}
    </div>;
}

function TxList({ wallet, txs, manage }: { wallet: Wallet; txs: Tx[]; manage?: boolean }) {
    return <div className="w-rows">
        {txs.map((tx) => <TxRow key={tx.id} wallet={wallet} tx={tx} manage={manage} />)}
    </div>;
}

function accountSeries(wallet: Wallet, account: Account, days: number) {
    const today = new Date(todayISO());
    const points: { date: string; value: number }[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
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
}

function TrendChart({ points, color }: { points: { date: string; value: number }[]; color: string }) {
    const width = 320;
    const height = 120;
    const pad = 8;
    const values = points.map((point) => point.value);
    const low = Math.min(0, ...values);
    const high = Math.max(0, ...values);
    const span = high - low || 1;
    const x = (index: number) => pad + (index / Math.max(points.length - 1, 1)) * (width - pad * 2);
    const y = (value: number) => pad + (1 - (value - low) / span) * (height - pad * 2);
    const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ');
    const area = `${line} L${x(points.length - 1).toFixed(1)},${y(low).toFixed(1)} L${x(0).toFixed(1)},${y(low).toFixed(1)} Z`;
    return <svg className="w-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="اتجاه رصيد الحساب في آخر 30 يوم" preserveAspectRatio="none">
        <defs>
            <linearGradient id="w-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.38" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
        </defs>
        <path d={area} fill="url(#w-area-fill)" />
        <line x1={pad} x2={width - pad} y1={y(0)} y2={y(0)} stroke="#ff8080" strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>;
}

function AccountDetail({ wallet, account, onBack }: { wallet: Wallet; account: Account; onBack: () => void }) {
    const [editing, setEditing] = useState(false);
    const color = accountColor(account);
    const balance = wallet.balances[account.id] || 0;
    const series = accountSeries(wallet, account, 30);
    const start = series[0] ? series[0].value : 0;
    const change = start === 0 ? null : Math.round(((balance - start) / Math.abs(start)) * 100);
    const txs = wallet.allTx.filter((tx) => tx.a === account.id || tx.to === account.id);

    return <div className="w-detail" style={{ '--acc': color } as React.CSSProperties}>
        <div className="w-detail-head">
            <button type="button" className="w-round-btn" onClick={onBack} aria-label="رجوع">→</button>
            <span className="w-detail-title">تفاصيل الحساب</span>
            <button type="button" className="w-round-btn" onClick={() => setEditing((value) => !value)} aria-label="تعديل الحساب">✎</button>
        </div>

        <div className="w-detail-id">
            <span className="w-detail-avatar" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} /></span>
            <span className="w-detail-name">{account.name}</span>
        </div>

        <div className="w-detail-balance">
            <span className="w-detail-label">الرصيد دلوقتي</span>
            <strong className="w-detail-value"><Amount value={balance} /></strong>
            <span className={change === null ? 'w-detail-change' : change >= 0 ? 'w-detail-change is-up' : 'w-detail-change is-down'}>
                آخر 30 يوم {change === null ? '—' : `${change > 0 ? '+' : ''}${change}٪`}
            </span>
        </div>

        <div className="w-chart-wrap">
            <TrendChart points={series} color={color} />
            <div className="w-chart-axis">
                <span>{series[0] ? formatDay(series[0].date) : ''}</span>
                <span>النهاردة</span>
            </div>
        </div>

        {editing ? <AccountEditor wallet={wallet} account={account} onDone={() => setEditing(false)} /> : null}

        <Group label="حركات الحساب" heading>
            {txs.length === 0
                ? <Paragraph>مفيش حركات على الحساب ده لسه.</Paragraph>
                : <TxList wallet={wallet} txs={txs.slice(0, 20)} />}
        </Group>
    </div>;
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
            ? { ...item, name: name.trim(), opening: value, color }
            : item)));
        wallet.setIcons({ ...wallet.icons, [account.id]: icon });
        onDone();
    };

    const remove = () => {
        if (used) { setError('الحساب ده فيه حركات مسجلة، مش هينفع يتحذف.'); return; }
        wallet.setAccounts(wallet.accounts.filter((item) => item.id !== account.id));
        onDone();
    };

    return <div className="w-editor">
        <div className="w-editor-head">
            <strong className="w-editor-title">تعديل حساب</strong>
            <span className="w-editor-balance"><Amount value={wallet.balances[account.id] || 0} /></span>
        </div>
        <TextField label="اسم الحساب" value={name} onChange={changeName} />
        <TextField label="رصيد البداية" value={opening} onChange={(value) => setOpening(cleanAmount(value))} />
        <IconPicker value={icon} onChange={(value) => { setIcon(value); setAuto(false); }} />
        <ColorPicker value={color} onChange={(value) => { setColor(value); setAuto(false); }} />
        {error ? <Callout title="محتاج تصحيح" tone="danger">{error}</Callout> : null}
        <div className="w-actions">
            <FileButton variant="primary" compact onClick={save}>احفظ</FileButton>
            <FileButton variant="secondary" compact onClick={onDone}>رجوع</FileButton>
            <FileButton variant="ghost" compact onClick={() => {
                if (confirmDelete) remove();
                else setConfirmDelete(true);
            }}>{confirmDelete ? 'متأكد من الحذف؟' : 'حذف الحساب'}</FileButton>
        </div>
        {used ? <Caption>الحساب ده فيه حركات، عشان كده مش هينفع يتحذف.</Caption> : null}
    </div>;
}

function Home({ wallet }: { wallet: Wallet }) {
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

    const catTotals: Record<string, number> = {};
    const itemTotals: Record<string, number> = {};
    monthTx.forEach((tx) => {
        if (tx.t !== 'out') return;
        const cat = tx.c || 'تانية';
        catTotals[cat] = (catTotals[cat] || 0) + (Number(tx.amt) || 0);
        const name = (tx.n || '').trim();
        if (name) itemTotals[name] = (itemTotals[name] || 0) + (Number(tx.amt) || 0);
    });
    const topCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const topItems = Object.entries(itemTotals).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, amt]) => ({ n, amt }));
    const prevMonth = shiftMonth(now, -1);
    const prevSpent = wallet.allTx.filter((tx) => tx.t === 'out' && tx.d.slice(0, 7) === prevMonth).reduce((sum, tx) => sum + (Number(tx.amt) || 0), 0);
    const diff = spent - prevSpent;
    const pct = prevSpent > 0 ? Math.round((diff / prevSpent) * 100) : null;
    const accTotals: Record<string, number> = {};
    monthTx.forEach((tx) => { if (tx.t === 'out') accTotals[tx.a] = (accTotals[tx.a] || 0) + (Number(tx.amt) || 0); });
    const topAcc = Object.entries(accTotals).sort((a, b) => b[1] - a[1])[0];
    const dayOfMonth = Number(todayISO().slice(8, 10)) || 1;
    const avgDaily = spent > 0 ? spent / dayOfMonth : 0;

    if (detailAccount) {
        return <AccountDetail wallet={wallet} account={detailAccount} onBack={() => setDetail('')} />;
    }

    return <>
        <Group>
            <div className="w-total-label"><span className="w-total-caption">My Money</span></div>
            <div className="w-total-row">
                <div className="w-total-box">
                    <span className="w-sq-icon" aria-hidden="true"><Icon name="wallet" size={20} /></span>
                    <div className="w-hero is-slim">
                        <strong className="w-hero-value"><Amount value={wallet.total} /></strong>
                    </div>
                </div>
                <div className="w-ayah-card">
                    <img className="w-ayah-img" src="./ayah-card.jpg" alt="آية من سورة الكهف" />
                </div>
            </div>
            {assetsTotal(wallet) > 0 ? <div className="w-asset-strip">
                <span className="w-asset-part">الأصول <b><Amount value={assetsTotal(wallet)} /></b></span>
                <span className="w-asset-part">الإجمالي مع الأصول <b><Amount value={wallet.total + assetsTotal(wallet)} /></b></span>
            </div> : null}
        </Group>

        <Group label="الحسابات" heading>
            <>
                <div className="w-tiles">
                        {wallet.accounts.map((account) => {
                            const balance = wallet.balances[account.id] || 0;
                            return <button
                                key={account.id}
                                type="button"
                                className="w-tile is-colored"
                                style={{ '--acc': accountColor(account) } as React.CSSProperties}
                                onClick={() => setDetail(account.id)}
                            >
                                <span className="w-tile-top">
                                    <span className="w-tile-lines">
                                        <span className="w-tile-name"><span className="w-acc-dot" aria-hidden="true" />{account.name}</span>
                                        <span className="w-tile-value"><Amount value={balance} /></span>
                                    </span>
                                    <span className="w-acc-icon" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={20} weight={2} /></span>
                                </span>
                                {balance < 0 ? <span className="w-tile-note">رصيد سالب</span> : null}
                            </button>;
                        })}
                        <Link to="/accounts" className="w-tile is-add">
                            <span className="w-tile-plus" aria-hidden="true">+</span>
                            <span className="w-tile-name">حساب جديد</span>
                        </Link>
                </div>
                
            </>
        </Group>

        <div className="w-add-row">
            <Link className="file-button w-square-add" data-variant="primary" to="/add" aria-label="سجّل حركة">+</Link>
        </div>

        <Group label="آخر الحركات" heading>
            {wallet.allTx.length === 0
                ? <Paragraph>لسه مفيش حركات.</Paragraph>
                : <TxList wallet={wallet} txs={wallet.allTx.slice(0, 6)} />}
            {wallet.allTx.length > 0
                ? <div className="w-actions"><Link className="file-button w-more-link" data-variant="secondary" to="/records">عرض المزيد</Link></div>
                : null}
        </Group>
        {topCats.length > 0 ? <Group label="صرفت أكتر في إيه الشهر ده" heading>
            <div className="w-top-list">
                {topCats.map(([cat, amount]) => <div className="w-top-row" key={cat}>
                    <span className="w-top-name"><span className="w-cat-icon" aria-hidden="true"><Icon name={catStyle(cat).icon} /></span>{cat}</span>
                    <span className="w-top-amt"><Amount value={amount} /></span>
                    <span className="w-top-bar"><span style={{ width: `${Math.max(6, Math.round((amount / topCats[0][1]) * 100))}%`, background: catStyle(cat).color }} /></span>
                </div>)}
            </div>
            {topItems.length > 0 ? <div className="w-top-items">
                {topItems.map((item) => <span className="w-top-chip" key={item.n}>{item.n} · <Amount value={item.amt} /></span>)}
            </div> : null}
            <Facts items={[
                { label: 'الشهر ده', value: formatMoney(spent) },
                { label: 'الشهر اللي فات', value: formatMoney(prevSpent) },
                { label: 'الفرق', value: pct === null ? formatMoney(diff) : `${formatMoney(diff)} (${pct > 0 ? '+' : ''}${pct}%)` },
                { label: 'أكتر حساب بيتصرف منه', value: topAcc ? accountName(wallet, topAcc[0]) : '—' },
                { label: 'متوسط الصرف اليومي', value: formatMoney(Math.round(avgDaily)) },
            ]} />
        </Group> : null}
    </>;
}

function AddScreen({ wallet }: { wallet: Wallet }) {
    const first = wallet.accounts[0] ? wallet.accounts[0].id : '';
    const second = wallet.accounts[1] ? wallet.accounts[1].id : first;
    const amountRef = useRef<HTMLInputElement | null>(null);
    const [kind, setKind] = useState<Kind>('out');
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
    useEffect(() => { if (amountRef.current) amountRef.current.focus(); }, [wallet.accounts.length]);

    const cats = kind === 'in' ? INCOME_CATS : EXPENSE_CATS;

    const save = () => {
        const value = Number(amount);
        if (!value || value <= 0) { setSaved(''); setError('اكتب المبلغ الأول.'); return; }
        if (!isDate(date)) { setSaved(''); setError('التاريخ مش مظبوط، جرّب تختاره من جديد.'); return; }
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
        if (amountRef.current) amountRef.current.focus();
    };

    const saveLabel = kind === 'tr' ? 'سجّل التحويل' : kind === 'in' ? 'سجّل الدخل' : 'سجّل المصروف';

    return <>
        <Group label="نوع الحركة">
            <Chips
                options={[{ value: 'out', label: 'مصروف' }, { value: 'in', label: 'دخل' }, { value: 'tr', label: 'تحويل' }]}
                value={kind}
                onChange={(value) => { setKind(value as Kind); setCategory(''); setError(''); setSaved(''); }}
            />
        </Group>

        <div className="w-field">
            <label className="w-field-label" htmlFor="w-amount">المبلغ بالجنيه</label>
            <div className="w-amount-field">
                <input
                    id="w-amount"
                    ref={amountRef}
                    className="w-amount-input"
                    dir="ltr"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    value={amount}
                    onChange={(event) => { setAmount(cleanAmount(event.target.value)); setSaved(''); }}
                    onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); save(); } }}
                />
            </div>
        </div>

        {kind === 'tr' ? <>
            <Group label="من حساب">
                <AccountChips wallet={wallet} value={account} onChange={(value) => { setAccount(value); setSaved(''); }} />
            </Group>
            <Group label="إلى حساب">
                <AccountChips wallet={wallet} value={target} onChange={(value) => { setTarget(value); setSaved(''); }} />
            </Group>
        </> : <>
            <Group label="الحساب">
                <AccountChips wallet={wallet} value={account} onChange={(value) => { setAccount(value); setSaved(''); }} />
            </Group>
            <Group label="الفئة">
                <div className="w-chips">
                    {cats.map((item) => {
                        const look = catStyle(item);
                        return <span className="w-cat-chip" key={item} style={{ '--cat': look.color } as React.CSSProperties}>
                            <FileButton
                                variant="secondary"
                                compact
                                selected={category === item}
                                onClick={() => { setCategory(item); setSaved(''); }}
                            ><span className="w-cat-icon" aria-hidden="true"><Icon name={look.icon} /></span>{item}</FileButton>
                        </span>;
                    })}
                </div>
            </Group>
        </>}

        <Group label="ملاحظة (اختياري)">
            <TextField label="اكتب ملاحظة قصيرة" value={note} onChange={(value) => { setNote(value); setSaved(''); }} />
        </Group>

        <Group label="التاريخ">
            <div className="w-chips">
                <FileButton variant="secondary" compact selected={date === todayISO()} onClick={() => setDate(todayISO())}>النهاردة</FileButton>
                <FileButton variant="secondary" compact selected={date === yesterdayISO()} onClick={() => setDate(yesterdayISO())}>امبارح</FileButton>
                <FileButton variant="ghost" compact onClick={() => setShowDate((value) => !value)}>{showDate ? 'إخفاء التاريخ' : 'تاريخ تاني'}</FileButton>
            </div>
            {showDate ? <input className="w-date" type="date" dir="ltr" value={date} onChange={(event) => { setDate(event.target.value); setSaved(''); }} /> : null}
        </Group>

        {error ? <Callout title="محتاج تصحيح" tone="danger">{error}</Callout> : null}
        {saved ? <Callout title="تمام" tone="note">{saved}</Callout> : null}

        <div className="w-actions">
            <FileButton variant="primary" onClick={save}>{saveLabel}</FileButton>
            <Link className="file-hover-underline w-link" to="/">رجوع للرئيسية</Link>
        </div>
    </>;
}

function Stats({ wallet }: { wallet: Wallet }) {
    const [mode, setMode] = useState('month');
    const [month, setMonth] = useState(todayISO().slice(0, 7));
    const [year, setYear] = useState(todayISO().slice(0, 4));
    const isYear = mode === 'year';
    const label = isYear ? year : monthLabel(month);
    const inPeriod = (tx: Tx) => (isYear ? tx.d.slice(0, 4) === year : tx.d.slice(0, 7) === month);
    const periodTx = wallet.allTx.filter(inPeriod);

    const nav = <div className="w-month">
        <FileButton variant="ghost" compact onClick={() => {
            if (isYear) setYear(String(Number(year) - 1));
            else setMonth(shiftMonth(month, -1));
        }}>السابق</FileButton>
        <strong className="w-month-name">{label}</strong>
        <FileButton variant="ghost" compact onClick={() => {
            if (isYear) setYear(String(Number(year) + 1));
            else setMonth(shiftMonth(month, 1));
        }}>التالي</FileButton>
    </div>;

    let income = 0;
    let expense = 0;
    const byCategory: Record<string, number> = {};
    const byAccount: Record<string, number> = {};
    periodTx.forEach((tx) => {
        const value = Number(tx.amt) || 0;
        if (tx.t === 'in') income += value;
        if (tx.t === 'out') {
            expense += value;
            const key = tx.c || 'تانية';
            byCategory[key] = (byCategory[key] || 0) + value;
            byAccount[tx.a] = (byAccount[tx.a] || 0) + value;
        }
    });
    const left = income - expense;

    const cats = Object.keys(byCategory)
        .map((key) => ({ key, value: byCategory[key] }))
        .sort((a, b) => b.value - a.value);
    const accs = wallet.accounts
        .map((account) => ({ account, value: byAccount[account.id] || 0 }))
        .filter((row) => row.value > 0)
        .sort((a, b) => b.value - a.value);

    const top = periodTx
        .filter((tx) => tx.t === 'out')
        .sort((a, b) => (Number(b.amt) || 0) - (Number(a.amt) || 0))
        .slice(0, 5);

    return <>
        <Group label="الفترة">
            <Chips options={[{ value: 'month', label: 'شهر' }, { value: 'year', label: 'سنة' }]} value={mode} onChange={setMode} />
            {nav}
            <div className="w-hero">
                <span className="w-hero-label">صرفت في {label}</span>
                <strong className="w-hero-value"><Amount value={expense} /></strong>
                <span className="w-hero-meta">{periodTx.length === 0 ? 'مفيش حركات في الفترة دي.' : `${periodTx.length} حركة في الفترة`}</span>
            </div>
            <Facts items={[
                { label: 'الدخل', value: formatMoney(income) },
                { label: 'الفاضل', value: formatMoney(left) },
                { label: 'عدد الحركات', value: String(periodTx.length) },
            ]} />
        </Group>

        <Group label="المصاريف على إيه" heading>
            {cats.length === 0
                ? <Paragraph>لما تسجل مصاريف، هتشوف هنا الفئة اللي واخدة أكتر فلوس.</Paragraph>
                : <div className="w-bars" role="list" aria-label={`المصاريف بالفئة ${label}`}>
                    {cats.map((row) => {
                        const look = catStyle(row.key);
                        const share = expense > 0 ? Math.round((row.value / expense) * 100) : 0;
                        return <div className="w-bar" role="listitem" key={row.key} style={{ '--cat': look.color } as React.CSSProperties}>
                            <div className="w-bar-head">
                                <span className="w-bar-name"><span className="w-cat-icon" aria-hidden="true"><Icon name={look.icon} /></span>{row.key}</span>
                                <span className="w-bar-value"><bdi dir="ltr">{formatMoney(row.value)}</bdi> · {share}٪</span>
                            </div>
                            <div className="w-bar-track"><span className="w-bar-fill" style={{ width: `${Math.max(share, 4)}%` }} /></div>
                        </div>;
                    })}
                </div>}
        </Group>

        <Group label="المصاريف من كل حساب" heading>
            {accs.length === 0
                ? <Paragraph>مفيش مصاريف مسجلة على أي حساب في الفترة دي.</Paragraph>
                : <div className="w-bars" role="list" aria-label={`المصاريف بالحساب ${label}`}>
                    {accs.map((row) => {
                        const color = accountColor(row.account);
                        const share = expense > 0 ? Math.round((row.value / expense) * 100) : 0;
                        return <div className="w-bar" role="listitem" key={row.account.id} style={{ '--cat': color } as React.CSSProperties}>
                            <div className="w-bar-head">
                                <span className="w-bar-name"><span className="w-cat-icon" aria-hidden="true"><Icon name={accountIcon(row.account, wallet.icons)} /></span>{row.account.name}</span>
                                <span className="w-bar-value"><bdi dir="ltr">{formatMoney(row.value)}</bdi> · {share}٪</span>
                            </div>
                            <div className="w-bar-track"><span className="w-bar-fill" style={{ width: `${Math.max(share, 4)}%` }} /></div>
                        </div>;
                    })}
                </div>}
        </Group>

        <Group label="أكبر ٥ مصاريف" heading>
            {top.length === 0
                ? <Paragraph>مفيش مصاريف في الفترة دي.</Paragraph>
                : <Rows>
                    {top.map((tx) => <Row
                        key={tx.id}
                        name={tx.c || 'مصروف'}
                        detail={`${accountName(wallet, tx.a)} · ${dayLabel(tx.d)}`}
                        value={formatMoney(Number(tx.amt) || 0)}
                    />)}
                </Rows>}
        </Group>
    </>;
}

function Records({ wallet }: { wallet: Wallet }) {
    const [query, setQuery] = useState('');
    const [kind, setKind] = useState('all');
    const [account, setAccount] = useState('all');
    const [category, setCategory] = useState('all');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    const categories = Array.from(new Set(wallet.allTx.filter((tx) => tx.t === 'out' && tx.c).map((tx) => String(tx.c))));
    const needle = query.trim().toLowerCase();
    const list = wallet.allTx.filter((tx) => {
        if (kind !== 'all' && tx.t !== kind) return false;
        if (account !== 'all' && tx.a !== account && tx.to !== account) return false;
        if (category !== 'all' && (tx.c || 'تانية') !== category) return false;
        if (from && tx.d < from) return false;
        if (to && tx.d > to) return false;
        if (needle) {
            const hay = [tx.n || '', tx.c || '', accountName(wallet, tx.a), tx.t === 'tr' ? accountName(wallet, tx.to) : '']
                .join(' ').toLowerCase();
            if (hay.indexOf(needle) === -1) return false;
        }
        return true;
    });
    const spent = list.filter((tx) => tx.t === 'out').reduce((sum, tx) => sum + (Number(tx.amt) || 0), 0);
    const earned = list.filter((tx) => tx.t === 'in').reduce((sum, tx) => sum + (Number(tx.amt) || 0), 0);

    return <>
        <Group label="السجلات" heading>
            <TextField label="دور على حركة" value={query} onChange={setQuery} />
            <span className="w-paste-label">النوع</span>
            <Chips
                options={[
                    { value: 'all', label: 'الكل' },
                    { value: 'out', label: 'مصروف' },
                    { value: 'in', label: 'دخل' },
                    { value: 'tr', label: 'تحويل' },
                ]}
                value={kind}
                onChange={setKind}
            />
            <span className="w-paste-label">الحساب</span>
            <div className="w-chips">
                <FileButton variant="secondary" compact selected={account === 'all'} onClick={() => setAccount('all')}>كل الحسابات</FileButton>
                {wallet.accounts.map((item) => <span className="w-acc-chip" key={item.id} style={{ '--acc': accountColor(item) } as React.CSSProperties}>
                    <FileButton variant="secondary" compact selected={account === item.id} onClick={() => setAccount(item.id)}>
                        <span className="w-acc-dot" aria-hidden="true" />{item.name}
                    </FileButton>
                </span>)}
            </div>
            {categories.length > 0 ? <>
                <span className="w-paste-label">التصنيف</span>
                <div className="w-chips">
                    <FileButton variant="secondary" compact selected={category === 'all'} onClick={() => setCategory('all')}>كل التصنيفات</FileButton>
                    {categories.map((name) => <span className="w-acc-chip" key={name} style={{ '--acc': catStyle(name).color } as React.CSSProperties}>
                        <FileButton variant="secondary" compact selected={category === name} onClick={() => setCategory(name)}>
                            <span className="w-acc-dot" aria-hidden="true" />{name}
                        </FileButton>
                    </span>)}
                </div>
            </> : null}
            <span className="w-paste-label">من تاريخ</span>
            <input className="w-date" type="date" dir="ltr" value={from} onChange={(event) => setFrom(event.target.value)} />
            <span className="w-paste-label">لحد تاريخ</span>
            <input className="w-date" type="date" dir="ltr" value={to} onChange={(event) => setTo(event.target.value)} />
            <div className="w-actions">
                <FileButton variant="ghost" compact onClick={() => {
                    setQuery(''); setKind('all'); setAccount('all'); setCategory('all'); setFrom(''); setTo('');
                }}>امسح الفلاتر</FileButton>
            </div>
        </Group>

        <Group label="النتيجة" heading>
            <Facts items={[
                { label: 'عدد الحركات', value: String(list.length) },
                { label: 'صرفت', value: formatMoney(spent) },
                { label: 'دخل', value: formatMoney(earned) },
            ]} />
            {list.length === 0
                ? <Callout title="مفيش حركات مطابقة" tone="note">جرّب تشيل فلتر أو تدور بكلمة تانية.</Callout>
                : <>
                    <TxList wallet={wallet} txs={list} manage />
                    
                </>}
        </Group>
    </>;
}

function Help() {
    return <>
        <Group label="مساعدة" heading>
        </Group>
        <Group label="تسجيل حركة" heading>
        </Group>
        <Group label="السجلات" heading>
        </Group>
        <Group label="الإحصائيات" heading>
        </Group>
        <Group label="الحسابات" heading>
        </Group>
        <Group label="بياناتك فين" heading>
        </Group>
    </>;
}

function nextMonthDate(date: string) {
    const parts = date.split('-').map(Number);
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    const probe = new Date(year, month, 1);
    const lastDay = new Date(probe.getFullYear(), probe.getMonth() + 1, 0).getDate();
    const safeDay = Math.min(day || 1, lastDay);
    return `${probe.getFullYear()}-${String(probe.getMonth() + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

function Budgets({ wallet }: { wallet: Wallet }) {
    const [cat, setCat] = useState(EXPENSE_CATS[0]);
    const [limit, setLimit] = useState('');
    const [notice, setNotice] = useState('');
    const month = todayISO().slice(0, 7);
    const spentByCat: Record<string, number> = {};
    wallet.allTx.forEach((tx) => {
        if (tx.t !== 'out' || tx.d.slice(0, 7) !== month) return;
        const key = tx.c || 'تانية';
        spentByCat[key] = (spentByCat[key] || 0) + (Number(tx.amt) || 0);
    });

    const save = () => {
        const value = Number(limit);
        if (!value || value <= 0) { setNotice('اكتب مبلغ الحد الأول.'); return; }
        const existing = wallet.budgets.filter((item) => item.cat === cat)[0];
        if (existing) {
            wallet.setBudgets(wallet.budgets.map((item) => item.id === existing.id ? { ...item, limit: value } : item));
            setNotice(`اتغيّر حد «${cat}».`);
        } else {
            wallet.setBudgets(wallet.budgets.concat([{ id: newId(), cat, limit: value }]));
            setNotice(`اتضاف حد لـ «${cat}».`);
        }
        setLimit('');
    };

    return <>
        <Group label="الميزانيات" heading>
            {wallet.budgets.length === 0
                ? <Callout title="لسه مفيش حدود" tone="note">حدد أول ميزانية من تحت، مثلًا «أكل وشرب» بـ3000 ج.م في الشهر.</Callout>
                : <div className="w-bars" role="list" aria-label="الميزانيات">
                    {wallet.budgets.map((item) => {
                        const spent = spentByCat[item.cat] || 0;
                        const share = item.limit > 0 ? Math.round((spent / item.limit) * 100) : 0;
                        const over = spent > item.limit;
                        const look = catStyle(item.cat);
                        return <div className="w-bar" role="listitem" key={item.id} style={{ '--cat': over ? '#f87171' : look.color } as React.CSSProperties}>
                            <div className="w-bar-head">
                                <span className="w-bar-name"><span className="w-cat-icon" aria-hidden="true"><Icon name={look.icon} /></span>{item.cat}</span>
                                <span className="w-bar-value"><bdi dir="ltr">{formatMoney(spent)}</bdi> من <bdi dir="ltr">{formatMoney(item.limit)}</bdi> · {share}٪</span>
                            </div>
                            <div className="w-bar-track"><span className="w-bar-fill" style={{ width: `${Math.min(Math.max(share, 2), 100)}%` }} /></div>
                            <div className="w-bar-foot">
                                <span className={over ? 'w-bar-note is-over' : 'w-bar-note'}>
                                    {over
                                        ? <>عدّيت الحد بـ <bdi dir="ltr">{formatMoney(spent - item.limit)}</bdi></>
                                        : <>فاضل <bdi dir="ltr">{formatMoney(item.limit - spent)}</bdi></>}
                                </span>
                                <FileButton variant="ghost" compact onClick={() => wallet.setBudgets(wallet.budgets.filter((row) => row.id !== item.id))}>حذف</FileButton>
                            </div>
                        </div>;
                    })}
                </div>}
        </Group>

        <Group label="حد جديد" heading>
            <span className="w-paste-label">التصنيف</span>
            <Chips options={EXPENSE_CATS.map((name) => ({ value: name, label: name }))} value={cat} onChange={setCat} />
            <TextField label="الحد الشهري" value={limit} onChange={(value) => setLimit(cleanAmount(value))} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={save}>احفظ الحد</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function PlannedScreen({ wallet }: { wallet: Wallet }) {
    const first = wallet.accounts[0] ? wallet.accounts[0].id : '';
    const [title, setTitle] = useState('');
    const [amt, setAmt] = useState('');
    const [acc, setAcc] = useState(first);
    const [cat, setCat] = useState(EXPENSE_CATS[0]);
    const [date, setDate] = useState(todayISO());
    const [repeat, setRepeat] = useState('once');
    const [notice, setNotice] = useState('');

    const open = wallet.planned.filter((item) => !item.done).sort((a, b) => (a.d < b.d ? -1 : 1));
    const done = wallet.planned.filter((item) => item.done);

    const add = () => {
        const value = Number(amt);
        if (!title.trim()) { setNotice('اكتب اسم الدفعة.'); return; }
        if (!value || value <= 0) { setNotice('اكتب المبلغ.'); return; }
        wallet.setPlanned(wallet.planned.concat([{
            id: newId(), title: title.trim(), amt: value, a: acc || first, d: date || todayISO(), cat, repeat,
        }]));
        setTitle(''); setAmt('');
        setNotice('اتضافت الدفعة.');
    };

    const pay = (item: Planned) => {
        wallet.addTx({ id: newId(), d: todayISO(), t: 'out', amt: item.amt, a: item.a, c: item.cat || 'تانية', n: item.title });
        if (item.repeat === 'month') {
            wallet.setPlanned(wallet.planned.map((row) => row.id === item.id ? { ...row, d: nextMonthDate(row.d) } : row));
        } else {
            wallet.setPlanned(wallet.planned.map((row) => row.id === item.id ? { ...row, done: true } : row));
        }
    };

    return <>
        <Group label="المدفوعات المخططة" heading>
            {open.length === 0
                ? <Callout title="مفيش دفعات مخططة" tone="note">ضيف مثلًا «إيجار الشهر» أو «نت البيت».</Callout>
                : <div className="w-rows">
                    {open.map((item) => <div className="w-plan-row" key={item.id}>
                        <span className="w-row-text">
                            <span className="w-row-title">{item.title}</span>
                            <span className="w-row-detail">{accountName(wallet, item.a)} · {formatDay(item.d)}{item.repeat === 'month' ? ' · كل شهر' : ''}</span>
                        </span>
                        <span className="w-amount"><Amount value={item.amt} /></span>
                        <div className="w-row-actions">
                            <FileButton variant="primary" compact onClick={() => pay(item)}>سجّلها</FileButton>
                            <FileButton variant="ghost" compact onClick={() => wallet.setPlanned(wallet.planned.filter((row) => row.id !== item.id))}>حذف</FileButton>
                        </div>
                    </div>)}
                </div>}
            {done.length > 0 ? <Caption>{done.length} دفعة خلصت واتسجلت في حسابها.</Caption> : null}
        </Group>

        <Group label="دفعة جديدة" heading>
            <TextField label="اسم الدفعة" value={title} onChange={setTitle} />
            <TextField label="المبلغ" value={amt} onChange={(value) => setAmt(cleanAmount(value))} />
            <span className="w-paste-label">الحساب</span>
            <AccountChips wallet={wallet} value={acc} onChange={setAcc} />
            <span className="w-paste-label">التصنيف</span>
            <Chips options={EXPENSE_CATS.map((name) => ({ value: name, label: name }))} value={cat} onChange={setCat} />
            <span className="w-paste-label">الميعاد</span>
            <input className="w-date" type="date" dir="ltr" value={date} onChange={(event) => setDate(event.target.value)} />
            <span className="w-paste-label">التكرار</span>
            <Chips options={[{ value: 'once', label: 'مرة واحدة' }, { value: 'month', label: 'كل شهر' }]} value={repeat} onChange={setRepeat} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف الدفعة</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Goals({ wallet }: { wallet: Wallet }) {
    const [title, setTitle] = useState('');
    const [target, setTarget] = useState('');
    const [date, setDate] = useState('');
    const [adding, setAdding] = useState('');
    const [amount, setAmount] = useState('');
    const [notice, setNotice] = useState('');

    const add = () => {
        const value = Number(target);
        if (!title.trim() || !value || value <= 0) { setNotice('اكتب اسم الهدف والمبلغ المطلوب.'); return; }
        wallet.setGoals(wallet.goals.concat([{ id: newId(), title: title.trim(), target: value, saved: 0, d: date }]));
        setTitle(''); setTarget(''); setDate('');
        setNotice('اتضاف الهدف.');
    };

    const put = (id: string) => {
        const value = Number(amount);
        if (!value || value <= 0) { setNotice('اكتب المبلغ اللي هتحوشه.'); return; }
        wallet.setGoals(wallet.goals.map((goal) => goal.id === id ? { ...goal, saved: (Number(goal.saved) || 0) + value } : goal));
        setAdding(''); setAmount('');
        setNotice('اتضاف للحصالة.');
    };

    return <>
        <Group label="الأهداف" heading>
            {wallet.goals.length === 0
                ? <Callout title="لسه مفيش أهداف" tone="note">ضيف هدفك الأول من تحت.</Callout>
                : <div className="w-bars" role="list" aria-label="الأهداف">
                    {wallet.goals.map((goal) => {
                        const saved = Number(goal.saved) || 0;
                        const share = goal.target > 0 ? Math.round((saved / goal.target) * 100) : 0;
                        const finished = saved >= goal.target;
                        return <div className="w-bar" role="listitem" key={goal.id} style={{ '--cat': finished ? '#4ade80' : '#38bdf8' } as React.CSSProperties}>
                            <div className="w-bar-head">
                                <span className="w-bar-name"><span className="w-cat-icon" aria-hidden="true"><Icon name="target" size={16} /></span>{goal.title}</span>
                                <span className="w-bar-value"><bdi dir="ltr">{formatMoney(saved)}</bdi> من <bdi dir="ltr">{formatMoney(goal.target)}</bdi></span>
                            </div>
                            <div className="w-bar-track"><span className="w-bar-fill" style={{ width: `${Math.min(Math.max(share, 2), 100)}%` }} /></div>
                            <div className="w-bar-foot">
                                <span className="w-bar-note">
                                    {finished
                                        ? 'خلصت الهدف 🎉'
                                        : <>فاضل <bdi dir="ltr">{formatMoney(goal.target - saved)}</bdi>{goal.d ? ` · لحد ${formatDay(goal.d)}` : ''}</>}
                                </span>
                                <div className="w-row-actions">
                                    <FileButton variant="secondary" compact onClick={() => {
                                        setAdding(adding === goal.id ? '' : goal.id);
                                        setAmount('');
                                    }}>حوش</FileButton>
                                    <FileButton variant="ghost" compact onClick={() => wallet.setGoals(wallet.goals.filter((row) => row.id !== goal.id))}>حذف</FileButton>
                                </div>
                            </div>
                            {adding === goal.id ? <div className="w-inline">
                                <TextField label="المبلغ" value={amount} onChange={(value) => setAmount(cleanAmount(value))} />
                                <FileButton variant="primary" compact onClick={() => put(goal.id)}>ضيف</FileButton>
                            </div> : null}
                        </div>;
                    })}
                </div>}
        </Group>

        <Group label="هدف جديد" heading>
            <TextField label="اسم الهدف" value={title} onChange={setTitle} />
            <TextField label="المبلغ المطلوب" value={target} onChange={(value) => setTarget(cleanAmount(value))} />
            <span className="w-paste-label">لحد تاريخ (اختياري)</span>
            <input className="w-date" type="date" dir="ltr" value={date} onChange={(event) => setDate(event.target.value)} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف الهدف</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Debts({ wallet }: { wallet: Wallet }) {
    const [who, setWho] = useState('');
    const [amt, setAmt] = useState('');
    const [dir, setDir] = useState('they');
    const [note, setNote] = useState('');
    const [notice, setNotice] = useState('');

    const open = wallet.debts.filter((item) => !item.done);
    const they = open.filter((item) => item.dir === 'they');
    const me = open.filter((item) => item.dir === 'me');
    const theyTotal = they.reduce((sum, item) => sum + (Number(item.amt) || 0), 0);
    const meTotal = me.reduce((sum, item) => sum + (Number(item.amt) || 0), 0);

    const add = () => {
        const value = Number(amt);
        if (!who.trim() || !value || value <= 0) { setNotice('اكتب الاسم والمبلغ.'); return; }
        wallet.setDebts(wallet.debts.concat([{ id: newId(), who: who.trim(), amt: value, dir: dir as 'they' | 'me', n: note.trim() }]));
        setWho(''); setAmt(''); setNote('');
        setNotice('اتضاف الدين.');
    };

    const row = (item: { id: string; who: string; amt: number; n?: string }) => <div className="w-plan-row" key={item.id}>
        <span className="w-row-text">
            <span className="w-row-title">{item.who}</span>
            {item.n ? <span className="w-row-detail">{item.n}</span> : null}
        </span>
        <span className="w-amount"><Amount value={item.amt} /></span>
        <div className="w-row-actions">
            <FileButton variant="ghost" compact onClick={() => wallet.setDebts(wallet.debts.map((d) => d.id === item.id ? { ...d, done: true } : d))}>خلص</FileButton>
        </div>
    </div>;

    return <>
        <Group label="الديون" heading>
            <Facts items={[
                { label: 'ليّا عند الناس', value: formatMoney(theyTotal) },
                { label: 'عليّا للناس', value: formatMoney(meTotal) },
            ]} />
        </Group>

        <Group label="ليّا عند الناس" heading>
            {they.length === 0 ? <Paragraph>مفيش حد مديون لك.</Paragraph> : <div className="w-rows">{they.map(row)}</div>}
        </Group>

        <Group label="عليّا للناس" heading>
            {me.length === 0 ? <Paragraph>مفيش عليك حاجة.</Paragraph> : <div className="w-rows">{me.map(row)}</div>}
        </Group>

        <Group label="دين جديد" heading>
            <span className="w-paste-label">النوع</span>
            <Chips options={[{ value: 'they', label: 'ليّا عند الناس' }, { value: 'me', label: 'عليّا للناس' }]} value={dir} onChange={setDir} />
            <TextField label="الاسم" value={who} onChange={setWho} />
            <TextField label="المبلغ" value={amt} onChange={(value) => setAmt(cleanAmount(value))} />
            <TextField label="ملاحظة (اختياري)" value={note} onChange={setNote} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف الدين</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Accounts({ wallet }: { wallet: Wallet }) {
    const [editing, setEditing] = useState('');
    const [draftName, setDraftName] = useState('');
    const [draftOpening, setDraftOpening] = useState('');
    const [newName, setNewName] = useState('');
    const [newIcon, setNewIcon] = useState('');
    const [newColor, setNewColor] = useState('');
    const [draftIcon, setDraftIcon] = useState('');
    const [draftColor, setDraftColor] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [confirmDelete, setConfirmDelete] = useState('');
    const [paste, setPaste] = useState('');
    const [confirmRestore, setConfirmRestore] = useState(false);

    const used = (id: string) => wallet.allTx.some((tx) => tx.a === id || tx.to === id);

    const startEdit = (account: Account) => {
        setEditing(account.id);
        setDraftName(account.name);
        setDraftOpening(String(account.opening || ''));
        setDraftIcon(accountIcon(account, wallet.icons));
        setDraftColor(accountColor(account));
        setError('');
        setNotice('');
    };

    const saveEdit = () => {
        if (!draftName.trim()) { setError('اكتب اسم الحساب.'); return; }
        const opening = Number(cleanAmount(draftOpening) || '0') || 0;
        wallet.setAccounts(wallet.accounts.map((account) => account.id === editing
            ? { ...account, name: draftName.trim(), opening, color: draftColor || accountColor(account) }
            : account));
        if (draftIcon) wallet.setIcons({ ...wallet.icons, [editing]: draftIcon });
        setEditing('');
        setNotice('اتحفظ التعديل.');
        setError('');
    };

    const addAccount = () => {
        if (!newName.trim()) { setError('اكتب اسم الحساب الجديد.'); return; }
        const id = newId('acc');
        const suggestion = suggestFor(newName);
        const color = newColor || (suggestion ? suggestion.color : '');
        const icon = newIcon || (suggestion ? suggestion.icon : '');
        wallet.setAccounts(wallet.accounts.concat([{ id, name: newName.trim(), opening: 0, ...(color ? { color } : {}) }]));
        if (icon) wallet.setIcons({ ...wallet.icons, [id]: icon });
        setNewName('');
        setNewIcon('');
        setNewColor('');
        setNotice('اتضاف الحساب. تقدر تحط رصيد بدايته من «تعديل».');
        setError('');
    };

    const removeAccount = (account: Account) => {
        if (used(account.id)) { setError(`«${account.name}» فيه حركات مسجلة، مش هينفع يتحذف.`); return; }
        wallet.setAccounts(wallet.accounts.filter((item) => item.id !== account.id));
        setNotice('اتحذف الحساب.');
        setError('');
        setConfirmDelete('');
    };

    const doRestore = () => {
        try {
            const parsed = JSON.parse(paste);
            const accounts = parsed && parsed.accounts;
            const tx = parsed && parsed.tx;
            if (!Array.isArray(accounts) || !tx || typeof tx !== 'object') throw new Error('bad');
            const months: Record<string, Tx[]> = {};
            Object.keys(tx).forEach((month) => {
                if (Array.isArray(tx[month])) months[month] = tx[month];
            });
            wallet.restoreData({ accounts, tx: months });
            setPaste('');
            setConfirmRestore(false);
            setNotice('اترجعت النسخة الاحتياطية.');
            setError('');
        } catch (err) {
            setError('الكود مش مقروء. اتأكد إنك ناسخ النسخة كلها من أول { لآخر }.');
            setConfirmRestore(false);
        }
    };

    return <>
        <Group label="الحسابات" heading>
            <div className="w-tiles is-manage">
                {wallet.accounts.map((account) => <div className="w-tile is-static is-colored" key={account.id} style={{ '--acc': accountColor(account) } as React.CSSProperties}>
                    <span className="w-tile-top">
                        <span className="w-acc-icon" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={18} weight={2} /></span>
                        <span className="w-tile-name">{account.name}</span>
                    </span>
                    <span className="w-tile-value"><Amount value={wallet.balances[account.id] || 0} /></span>
                    <div className="w-row-actions">
                        <FileButton variant="ghost" compact onClick={() => startEdit(account)}>تعديل</FileButton>
                        <FileButton variant="ghost" compact onClick={() => {
                            if (confirmDelete === account.id) removeAccount(account);
                            else { setConfirmDelete(account.id); setError(''); setNotice(''); }
                        }}>{confirmDelete === account.id ? 'متأكد؟' : 'حذف'}</FileButton>
                    </div>
                </div>)}
            </div>
            {editing ? <div className="w-form">
                <TextField label="اسم الحساب" value={draftName} onChange={(value) => {
                    setDraftName(value);
                    const suggestion = suggestFor(value);
                    if (suggestion && draftIcon === '' && draftColor === '') { setDraftIcon(suggestion.icon); setDraftColor(suggestion.color); }
                }} />
                <TextField label="الرصيد اللي فيه دلوقتي" value={draftOpening} onChange={(value) => setDraftOpening(cleanAmount(value))} />
                <IconPicker value={draftIcon} onChange={setDraftIcon} />
                <ColorPicker value={draftColor} onChange={setDraftColor} />
                <div className="w-actions">
                    <FileButton variant="primary" compact onClick={saveEdit}>احفظ</FileButton>
                    <FileButton variant="ghost" compact onClick={() => setEditing('')}>إلغاء</FileButton>
                </div>
            </div> : null}
        </Group>

        <Group label="أضف حساب">
            <TextField label="اسم الحساب الجديد" value={newName} onChange={setNewName} />
            {newName.trim() ? <div className="w-acc-preview" style={{ '--acc': newColor || (suggestFor(newName) ? suggestFor(newName)!.color : '#94a3b8') } as React.CSSProperties}>
                <span className="w-acc-icon" aria-hidden="true"><Icon name={newIcon || (suggestFor(newName) ? suggestFor(newName)!.icon : 'wallet')} size={18} weight={2} /></span>
                <span className="w-acc-preview-name">{newName.trim()}</span>
            </div> : null}
            <IconPicker value={newIcon || (suggestFor(newName) ? suggestFor(newName)!.icon : '')} onChange={setNewIcon} />
            <ColorPicker value={newColor || (suggestFor(newName) ? suggestFor(newName)!.color : '')} onChange={setNewColor} />
            <div className="w-actions">
                <FileButton variant="secondary" compact onClick={addAccount}>أضف الحساب</FileButton>
            </div>
        </Group>

        {error ? <Callout title="محتاج تصحيح" tone="danger">{error}</Callout> : null}
        {notice ? <Callout title="تمام" tone="note">{notice}</Callout> : null}

        <Group label="نسخة احتياطية" heading>
            <div className="w-actions">
                <Link className="file-button" data-variant="secondary" to="/backup">افتح النسخة الاحتياطية</Link>
            </div>
        </Group>
    </>;
}


function assetsTotal(wallet: Wallet) {
    return wallet.assets.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
}

function daysLeft(date: string) {
    if (!date) return 0;
    const target = new Date(date + 'T00:00:00').getTime();
    const now = new Date(todayISO() + 'T00:00:00').getTime();
    return Math.round((target - now) / 86400000);
}

function Assets({ wallet }: { wallet: Wallet }) {
    const [title, setTitle] = useState('');
    const [value, setValue] = useState('');
    const [note, setNote] = useState('');
    const [notice, setNotice] = useState('');
    const total = assetsTotal(wallet);

    const add = () => {
        const amount = Number(value);
        if (!title.trim() || !amount || amount <= 0) { setNotice('اكتب اسم الأصل وقيمته.'); return; }
        wallet.setAssets(wallet.assets.concat([{ id: newId(), title: title.trim(), value: amount, n: note.trim() }]));
        setTitle(''); setValue(''); setNote('');
        setNotice('اتضاف الأصل.');
    };

    return <>
        <Group label="الأصول" heading>
            <Facts items={[
                { label: 'الكاش في الحسابات', value: formatMoney(wallet.total) },
                { label: 'الأصول', value: formatMoney(total) },
                { label: 'الإجمالي', value: formatMoney(wallet.total + total) },
            ]} />
        </Group>

        <Group label="أصولك" heading>
            {wallet.assets.length === 0
                ? <Callout title="لسه مفيش أصول" tone="note">ضيف أول أصل من تحت: اسمه وقيمته النهاردة.</Callout>
                : <div className="w-rows">
                    {wallet.assets.map((item) => <div className="w-plan-row" key={item.id}>
                        <span className="w-row-text">
                            <span className="w-row-title">{item.title}</span>
                            {item.n ? <span className="w-row-detail">{item.n}</span> : null}
                        </span>
                        <span className="w-amount"><Amount value={item.value} /></span>
                        <div className="w-row-actions">
                            <FileButton variant="ghost" compact onClick={() => wallet.setAssets(wallet.assets.filter((row) => row.id !== item.id))}>حذف</FileButton>
                        </div>
                    </div>)}
                </div>}
        </Group>

        <Group label="أصل جديد" heading>
            <TextField label="اسم الأصل" value={title} onChange={setTitle} />
            <TextField label="قيمته دلوقتي" value={value} onChange={(input) => setValue(cleanAmount(input))} />
            <TextField label="ملاحظة (اختياري)" value={note} onChange={setNote} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف الأصل</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function ShoppingLists({ wallet }: { wallet: Wallet }) {
    const first = wallet.accounts[0] ? wallet.accounts[0].id : '';
    const [title, setTitle] = useState('');
    const [acc, setAcc] = useState(first);
    const [open, setOpen] = useState('');
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [notice, setNotice] = useState('');

    const addList = () => {
        if (!title.trim()) { setNotice('اكتب اسم القايمة.'); return; }
        const id = newId();
        wallet.setLists(wallet.lists.concat([{ id, title: title.trim(), a: acc || first, items: [] }]));
        setTitle(''); setOpen(id);
        setNotice('اتعملت القايمة. ضيف فيها حاجات.');
    };

    const addItem = (listId: string) => {
        if (!name.trim()) { setNotice('اكتب اسم الحاجة.'); return; }
        const amount = Number(price) || 0;
        wallet.setLists(wallet.lists.map((list) => list.id === listId
            ? { ...list, items: list.items.concat([{ id: newId(), name: name.trim(), price: amount > 0 ? amount : undefined }]) }
            : list));
        setName(''); setPrice('');
        setNotice('اتضافت.');
    };

    const buy = (listId: string, itemId: string) => {
        const list = wallet.lists.filter((row) => row.id === listId)[0];
        const item = list ? list.items.filter((row) => row.id === itemId)[0] : undefined;
        if (!list || !item) return;
        if (item.price && item.price > 0) {
            wallet.addTx({ id: newId(), d: todayISO(), t: 'out', amt: item.price, a: list.a || first, c: 'تانية', n: item.name });
            setNotice(`اتسجلت حركة: ${item.name} بمبلغ ${formatMoney(item.price)}.`);
        } else {
            setNotice('اتعلم عليها كأنها اتجابت. مفيش سعر مكتوب، فمتسجلتش حركة.');
        }
        wallet.setLists(wallet.lists.map((row) => row.id === listId
            ? { ...row, items: row.items.map((one) => one.id === itemId ? { ...one, bought: true } : one) }
            : row));
    };

    return <>
        <Group label="قوايم المشتريات" heading>
            {wallet.lists.length === 0
                ? <Callout title="لسه مفيش قوايم" tone="note">اعمل قايمة من تحت، مثلًا «سوبر ماركت».</Callout>
                : null}
        </Group>

        {wallet.lists.map((list) => {
            const left = list.items.filter((item) => !item.bought);
            const done = list.items.filter((item) => item.bought);
            const sum = left.reduce((total, item) => total + (Number(item.price) || 0), 0);
            return <Group label={list.title} key={list.id} heading>
                <Caption>{accountName(wallet, list.a)} · فاضل {left.length} حاجة{sum > 0 ? ` · بحوالي ${formatMoney(sum)}` : ''}</Caption>
                {list.items.length === 0 ? <Paragraph>القايمة فاضية.</Paragraph> : <div className="w-rows">
                    {left.concat(done).map((item) => <div className="w-plan-row" key={item.id}>
                        <span className="w-row-text">
                            <span className="w-row-title" style={item.bought ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>{item.name}</span>
                            {item.price ? <span className="w-row-detail">حوالي <bdi dir="ltr">{formatMoney(item.price)}</bdi></span> : null}
                        </span>
                        <div className="w-row-actions">
                            {item.bought
                                ? <FileButton variant="ghost" compact onClick={() => wallet.setLists(wallet.lists.map((row) => row.id === list.id
                                    ? { ...row, items: row.items.map((one) => one.id === item.id ? { ...one, bought: false } : one) } : row))}>رجّعها</FileButton>
                                : <FileButton variant="secondary" compact onClick={() => buy(list.id, item.id)}>اشتريت</FileButton>}
                            <FileButton variant="ghost" compact onClick={() => wallet.setLists(wallet.lists.map((row) => row.id === list.id
                                ? { ...row, items: row.items.filter((one) => one.id !== item.id) } : row))}>حذف</FileButton>
                        </div>
                    </div>)}
                </div>}
                {open === list.id
                    ? <div className="w-inline">
                        <TextField label="اسم الحاجة" value={name} onChange={setName} />
                        <TextField label="السعر (اختياري)" value={price} onChange={(input) => setPrice(cleanAmount(input))} />
                        <FileButton variant="primary" compact onClick={() => addItem(list.id)}>ضيف</FileButton>
                    </div>
                    : <div className="w-row-actions">
                        <FileButton variant="secondary" compact onClick={() => { setOpen(list.id); setName(''); setPrice(''); }}>ضيف حاجة</FileButton>
                        <FileButton variant="ghost" compact onClick={() => wallet.setLists(wallet.lists.filter((row) => row.id !== list.id))}>امسح القايمة</FileButton>
                    </div>}
            </Group>;
        })}

        <Group label="قايمة جديدة" heading>
            <TextField label="اسم القايمة" value={title} onChange={setTitle} />
            <span className="w-paste-label">تتسجل على أنهي حساب</span>
            <AccountChips wallet={wallet} value={acc} onChange={setAcc} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={addList}>اعمل القايمة</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Warranties({ wallet }: { wallet: Wallet }) {
    const [product, setProduct] = useState('');
    const [until, setUntil] = useState('');
    const [note, setNote] = useState('');
    const [notice, setNotice] = useState('');

    const add = () => {
        if (!product.trim() || !isDate(until)) { setNotice('اكتب اسم الحاجة وتاريخ نهاية الضمان.'); return; }
        wallet.setWarranties(wallet.warranties.concat([{ id: newId(), product: product.trim(), until, n: note.trim() }]));
        setProduct(''); setUntil(''); setNote('');
        setNotice('اتضاف الضمان.');
    };

    const sorted = wallet.warranties.slice().sort((a, b) => a.until < b.until ? -1 : 1);

    return <>
        <Group label="الضمانات" heading>
        </Group>

        <Group label="ضماناتك" heading>
            {sorted.length === 0
                ? <Callout title="لسه مفيش ضمانات" tone="note">ضيف أول ضمان من تحت.</Callout>
                : <div className="w-rows">
                    {sorted.map((item) => {
                        const left = daysLeft(item.until);
                        const tone = left < 0 ? '#ff8080' : left <= 30 ? '#fbbf24' : '#4ade80';
                        return <div className="w-plan-row" key={item.id}>
                            <span className="w-row-text">
                                <span className="w-row-title">{item.product}</span>
                                <span className="w-row-detail">{item.n ? `${item.n} · ` : ''}لحد {formatDay(item.until)}</span>
                            </span>
                            <span className="w-badge" style={{ '--cat': tone, whiteSpace: 'nowrap' } as React.CSSProperties}>
                                {left < 0 ? 'خلص' : left === 0 ? 'النهاردة' : `${left}\u00A0يوم`}
                            </span>
                            <div className="w-row-actions">
                                <FileButton variant="ghost" compact onClick={() => wallet.setWarranties(wallet.warranties.filter((row) => row.id !== item.id))}>حذف</FileButton>
                            </div>
                        </div>;
                    })}
                </div>}
        </Group>

        <Group label="ضمان جديد" heading>
            <TextField label="اسم الحاجة" value={product} onChange={setProduct} />
            <span className="w-paste-label">الضمان لحد تاريخ</span>
            <input className="w-date" type="date" dir="ltr" value={until} onChange={(event) => setUntil(event.target.value)} />
            <TextField label="ملاحظة (اختياري)" value={note} onChange={setNote} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف الضمان</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Loyalty({ wallet }: { wallet: Wallet }) {
    const [store, setStore] = useState('');
    const [number, setNumber] = useState('');
    const [notice, setNotice] = useState('');

    const add = () => {
        if (!store.trim() || !number.trim()) { setNotice('اكتب اسم المحل أو البراند ورقم الكارت.'); return; }
        wallet.setLoyalty(wallet.loyalty.concat([{ id: newId(), store: store.trim(), number: number.trim() }]));
        setStore(''); setNumber('');
        setNotice('اتضاف الكارت.');
    };

    return <>
        <Group label="كروت الولاء" heading>
            {wallet.loyalty.length === 0
                ? <Callout title="لسه مفيش كروت" tone="note">ضيف أول كارت من تحت.</Callout>
                : <div className="w-rows">
                    {wallet.loyalty.map((item) => <div className="w-plan-row" key={item.id}>
                        <span className="w-row-text">
                            <span className="w-row-title">{item.store}</span>
                            <span className="w-row-detail" dir="ltr">{item.number}</span>
                        </span>
                        <div className="w-row-actions">
                            <CopyButton text={item.number} label="انسخ" variant="secondary" />
                            <FileButton variant="ghost" compact onClick={() => wallet.setLoyalty(wallet.loyalty.filter((row) => row.id !== item.id))}>حذف</FileButton>
                        </div>
                    </div>)}
                </div>}
        </Group>

        <Group label="كارت جديد" heading>
            <TextField label="اسم المحل" value={store} onChange={setStore} />
            <TextField label="رقم الكارت" value={number} onChange={setNumber} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف الكارت</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Rates({ wallet }: { wallet: Wallet }) {
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [rate, setRate] = useState('');
    const [pick, setPick] = useState('');
    const [amount, setAmount] = useState('');
    const [notice, setNotice] = useState('');

    const add = () => {
        const value = Number(rate);
        if (!code.trim() || !value || value <= 0) { setNotice('اكتب كود العملة وسعرها بالجنيه.'); return; }
        const id = newId();
        wallet.setRates(wallet.rates.concat([{ id, code: code.trim().toUpperCase(), name: name.trim() || code.trim().toUpperCase(), rate: value }]));
        setCode(''); setName(''); setRate(''); setPick(id);
        setNotice('اتضاف السعر.');
    };

    const chosen = wallet.rates.filter((item) => item.id === pick)[0] || wallet.rates[0];
    const entered = Number(amount) || 0;
    const result = chosen ? entered * (Number(chosen.rate) || 0) : 0;

    return <>
        <Group label="أسعار العملات" heading>
            {wallet.rates.length === 0
                ? <Callout title="لسه مفيش عملات" tone="note">ضيف عملة من تحت، مثلًا الدولار أو اليورو، واكتب سعرها النهاردة.</Callout>
                : <div className="w-rows">
                    {wallet.rates.map((item) => <div className="w-plan-row" key={item.id}>
                        <span className="w-row-text">
                            <span className="w-row-title">{item.name}</span>
                            <span className="w-row-detail" dir="ltr">{item.code}</span>
                        </span>
                        <span className="w-amount"><bdi dir="ltr">{formatMoney(item.rate)}</bdi></span>
                        <div className="w-row-actions">
                            <FileButton variant="ghost" compact onClick={() => wallet.setRates(wallet.rates.filter((row) => row.id !== item.id))}>حذف</FileButton>
                        </div>
                    </div>)}
                </div>}
        </Group>

        {wallet.rates.length > 0 ? <Group label="حوّل فلوس" heading>
            <span className="w-paste-label">العملة</span>
            <Chips options={wallet.rates.map((item) => ({ value: item.id, label: item.code }))} value={chosen ? chosen.id : ''} onChange={setPick} />
            <TextField label="المبلغ بالعملة" value={amount} onChange={(input) => setAmount(cleanAmount(input))} />
            {chosen && entered > 0
                ? <Facts items={[{ label: 'يعني بالجنيه', value: formatMoney(result) }]} />
                : null}
        </Group> : null}

        <Group label="عملة جديدة" heading>
            <TextField label="كود العملة" value={code} onChange={setCode} />
            <TextField label="اسمها" value={name} onChange={setName} />
            <TextField label="سعرها بالجنيه" value={rate} onChange={(input) => setRate(cleanAmount(input))} />
            <div className="w-actions">
                <FileButton variant="primary" compact onClick={add}>ضيف العملة</FileButton>
            </div>
            {notice ? <Caption>{notice}</Caption> : null}
        </Group>
    </>;
}

function Drawer({ open, onClose, hidden, onToggleHidden }: { open: boolean; onClose: () => void; hidden: boolean; onToggleHidden: () => void }) {
    if (!open) return null;
    const layer = <div className="w-drawer-layer" dir="rtl" lang="ar">
        <button type="button" className="w-scrim" aria-label="اقفل القايمة" onClick={onClose} />
        <aside className="w-drawer" role="dialog" aria-modal="true" aria-label="القايمة">
            <div className="w-drawer-head">
                <span className="w-avatar" aria-hidden="true">A</span>
                <span className="w-drawer-id">
                    <strong>Abu Ammar</strong>
                    <span>My Wallet</span>
                </span>
            </div>
            <div className="w-drawer-nav">
                <div className="w-drawer-item" onClick={onClose}><Link to="/"><span className="w-di" aria-hidden="true"><Icon name="home" size={17} /></span>الرئيسية</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/add"><span className="w-di" aria-hidden="true"><Icon name="plus" size={17} /></span>سجّل حركة</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/records"><span className="w-di" aria-hidden="true"><Icon name="list" size={17} /></span>السجلات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/report"><span className="w-di" aria-hidden="true"><Icon name="chart" size={17} /></span>الإحصائيات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/accounts"><span className="w-di" aria-hidden="true"><Icon name="grid" size={17} /></span>الحسابات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/budgets"><span className="w-di" aria-hidden="true"><Icon name="sliders" size={17} /></span>الميزانيات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/planned"><span className="w-di" aria-hidden="true"><Icon name="calendar" size={17} /></span>المدفوعات المخططة</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/goals"><span className="w-di" aria-hidden="true"><Icon name="target" size={17} /></span>الأهداف</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/debts"><span className="w-di" aria-hidden="true"><Icon name="coins" size={17} /></span>الديون</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/assets"><span className="w-di" aria-hidden="true"><Icon name="gem" size={17} /></span>الأصول</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/lists"><span className="w-di" aria-hidden="true"><Icon name="cart" size={17} /></span>قوايم المشتريات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/warranties"><span className="w-di" aria-hidden="true"><Icon name="shield" size={17} /></span>الضمانات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/loyalty"><span className="w-di" aria-hidden="true"><Icon name="card" size={17} /></span>كروت الولاء</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/rates"><span className="w-di" aria-hidden="true"><Icon name="exchange" size={17} /></span>أسعار العملات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/backup"><span className="w-di" aria-hidden="true"><Icon name="save" size={17} /></span>النسخة الاحتياطية</Link></div>
                <button type="button" className="w-drawer-item w-drawer-toggle" onClick={onToggleHidden}>
                    <span className="w-di" aria-hidden="true"><Icon name="eye" size={17} /></span>{hidden ? 'إظهار المبالغ' : 'إخفاء المبالغ'}
                    <span className="w-toggle-state">{hidden ? 'مخفية' : 'ظاهرة'}</span>
                </button>
                <div className="w-drawer-item" onClick={onClose}><Link to="/settings"><span className="w-di" aria-hidden="true"><Icon name="gear" size={17} /></span>الإعدادات</Link></div>
                <div className="w-drawer-item" onClick={onClose}><Link to="/help"><span className="w-di" aria-hidden="true"><Icon name="help" size={17} /></span>مساعدة</Link></div>
            </div>
        </aside>
    </div>;
    return createPortal(layer, document.body);
}

function Backup({ wallet }: { wallet: Wallet }) {
    const [paste, setPaste] = useState('');
    const [confirmRestore, setConfirmRestore] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const doRestore = () => {
        try {
            const parsed = JSON.parse(paste);
            const accounts = parsed && parsed.accounts;
            const tx = parsed && parsed.tx;
            if (!Array.isArray(accounts) || !tx || typeof tx !== 'object') throw new Error('bad');
            const months: Record<string, Tx[]> = {};
            Object.keys(tx).forEach((month) => {
                if (Array.isArray(tx[month])) months[month] = tx[month];
            });
            wallet.restoreData({ accounts, tx: months });
            setPaste('');
            setConfirmRestore(false);
            setNotice('اترجعت النسخة الاحتياطية.');
            setError('');
        } catch (err) {
            setError('الكود مش مقروء. اتأكد إنك ناسخ النسخة كلها من أول { لآخر }.');
            setConfirmRestore(false);
        }
    };

    return <>
        <Group label="النسخة الاحتياطية" heading>
            <div className="w-actions">
                <CopyButton text={JSON.stringify(wallet.exportData())} label="انسخ نسختي الاحتياطية" variant="secondary" />
            </div>
            <label className="w-paste-label" htmlFor="w-paste">الصق نسخة قديمة هنا للاسترجاع</label>
            <textarea id="w-paste" className="w-paste" dir="ltr" rows={4} value={paste} onChange={(event) => setPaste(event.target.value)} placeholder="{ ... }" />
            <div className="w-actions">
                <FileButton variant="secondary" compact onClick={() => {
                    if (!paste.trim()) { setError('الصق النسخة الأول.'); return; }
                    if (confirmRestore) doRestore();
                    else { setConfirmRestore(true); setError(''); setNotice(''); }
                }}>{confirmRestore ? 'متأكد؟ البيانات الحالية هتتستبدل' : 'استرجع من النسخة'}</FileButton>
                {confirmRestore ? <FileButton variant="ghost" compact onClick={() => setConfirmRestore(false)}>إلغاء</FileButton> : null}
            </div>
            {wallet.message ? <Caption>{wallet.message}</Caption> : null}
        </Group>
        {error ? <Callout title="محتاج تصحيح" tone="danger">{error}</Callout> : null}
        {notice ? <Callout title="تمام" tone="note">{notice}</Callout> : null}
    </>;
}

function Settings({ wallet, sync }: { wallet: Wallet; sync: ReturnType<typeof useSync> }) {
    const [confirmClear, setConfirmClear] = useState(false);
    const [notice, setNotice] = useState('');

    const clear = () => {
        wallet.restoreData({ accounts: DEFAULT_ACCOUNTS, tx: {} });
        setConfirmClear(false);
        setNotice('اتمسحت الحركات ورجعت الحسابات لحالتها الأولى.');
    };

    const [mail, setMail] = useState('');
    const [pass, setPass] = useState('');
    const syncLabel = sync.status === 'synced' ? 'متزامن' : sync.status === 'syncing' ? 'بزامن…' : sync.status === 'pending' ? 'مستني نت' : sync.status === 'conflict' ? 'في نسخة أحدث' : sync.status === 'error' ? 'مشكلة' : 'مش داخل';
    const syncTone = sync.status === 'synced' ? '#4ade80' : sync.status === 'pending' || sync.status === 'conflict' ? '#fbbf24' : sync.status === 'error' ? '#ff8080' : '#94a3b8';
    const syncCard = syncConfigured() ? <Group label="المزامنة" heading>
        {sync.email
            ? <>
                <Facts items={[
                    { label: 'الحساب', value: sync.email },
                    { label: 'الحالة', value: syncLabel },
                    { label: 'آخر مزامنة', value: sync.at ? new Date(sync.at).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—' },
                ]} />
                {sync.error ? <Caption>{sync.error}</Caption> : null}
                <div className="w-actions">
                    <FileButton variant="secondary" compact onClick={() => sync.syncNow()}>ارفع دلوقتي</FileButton>
                    <FileButton variant="ghost" compact onClick={() => sync.leave()}>خروج</FileButton>
                </div>
                {sync.status === 'conflict' ? <div className="w-actions">
                    <FileButton variant="secondary" compact onClick={() => sync.openRemote()}>افتح النسخة السحابية</FileButton>
                    <FileButton variant="ghost" compact onClick={() => sync.syncNow()}>ارفع نسختي أنا</FileButton>
                </div> : null}
            </>
            : <>
                <TextField label="الإيميل" value={mail} onChange={setMail} />
                <TextField label="الباسورد" value={pass} onChange={setPass} />
                <div className="w-actions">
                    <FileButton variant="primary" compact onClick={() => sync.signIn(mail.trim(), pass)}>دخول</FileButton>
                    <FileButton variant="secondary" compact onClick={() => sync.signUp(mail.trim(), pass)}>اعمل حساب جديد</FileButton>
                </div>
                {sync.error ? <Caption>{sync.error}</Caption> : null}
                
            </>}
    </Group> : null;

    return <>
        {syncCard}
        <Group label="بياناتك" heading>
            <Facts items={[
                { label: 'عدد الحسابات', value: String(wallet.accounts.length) },
                { label: 'عدد الحركات', value: String(wallet.allTx.length) },
            ]} />
            
        </Group>

        <Group label="الحسابات" heading>
            <div className="w-actions">
                <Link className="file-button" data-variant="secondary" to="/accounts">افتح الحسابات</Link>
            </div>
        </Group>

        <Group label="استرجاع نسخة" heading>
            <div className="w-actions">
                <Link className="file-button" data-variant="secondary" to="/backup">افتح النسخة الاحتياطية</Link>
            </div>
        </Group>

        <Group label="مسح البيانات" heading>
            <div className="w-actions">
                <FileButton variant="secondary" compact onClick={() => {
                    if (confirmClear) clear();
                    else { setConfirmClear(true); setNotice(''); }
                }}>{confirmClear ? 'متأكد؟ هتمسح كل حاجة' : 'امسح كل البيانات'}</FileButton>
                {confirmClear ? <FileButton variant="ghost" compact onClick={() => setConfirmClear(false)}>إلغاء</FileButton> : null}
            </div>
        </Group>

        {notice ? <Callout title="تمام" tone="note">{notice}</Callout> : null}
    </>;
}

export function App() {
    const wallet = useWallet();
    const [menu, setMenu] = useState(false);
    const [hidden, setHidden] = useLocalState<boolean>('w1.hide', false);
    const payload = wallet.ready ? wallet.exportData() : null;
    const sync = useSync(wallet.ready, payload, wallet.restoreData);
    setAmountsHidden(!!hidden);
    return <FileCard lang="ar" dir="rtl">
        {wallet.months.map((month) => <MonthSlice key={month} month={month} list={wallet.byMonth[month]} onHydrate={wallet.hydrateMonth} />)}
        <div className="w-page" key={hidden ? 'hidden' : 'shown'}>
        <div className="w-topbar">
            <button type="button" className="w-round-btn" aria-label="القايمة" onClick={() => setMenu(true)}>☰</button>
            <span className="w-brand">My Wallet</span>
        </div>
        {wallet.ready
            ? <Routes>
                <Route path="/" element={<Home wallet={wallet} />} />
                <Route path="/add" element={<AddScreen wallet={wallet} />} />
                <Route path="/records" element={<Records wallet={wallet} />} />
                <Route path="/report" element={<Stats wallet={wallet} />} />
                <Route path="/accounts" element={<Accounts wallet={wallet} />} />
                <Route path="/budgets" element={<Budgets wallet={wallet} />} />
                <Route path="/planned" element={<PlannedScreen wallet={wallet} />} />
                <Route path="/goals" element={<Goals wallet={wallet} />} />
                <Route path="/debts" element={<Debts wallet={wallet} />} />
                <Route path="/assets" element={<Assets wallet={wallet} />} />
                <Route path="/lists" element={<ShoppingLists wallet={wallet} />} />
                <Route path="/warranties" element={<Warranties wallet={wallet} />} />
                <Route path="/loyalty" element={<Loyalty wallet={wallet} />} />
                <Route path="/rates" element={<Rates wallet={wallet} />} />
                <Route path="/backup" element={<Backup wallet={wallet} />} />
                <Route path="/settings" element={<Settings wallet={wallet} sync={sync} />} />
                <Route path="/help" element={<Help />} />
            </Routes>
            : <Group label="لحظة واحدة"><Paragraph>بجيب بياناتك…</Paragraph></Group>}
        <Drawer open={menu} onClose={() => setMenu(false)} hidden={!!hidden} onToggleHidden={() => setHidden(!hidden)} />
        </div>
    </FileCard>;
}
