import React, { useEffect, useRef, useState } from 'react';
import {
    Wallet, CreditCard, Landmark, Smartphone, Signal, SatelliteDish, Globe, Zap, Store,
    BarChart3, Megaphone, Coins, ShoppingBag, ShoppingCart, Car, Home as HomeIcon, Plane, Gift,
    Briefcase, Banknote, Pill, Film, Shirt, Wrench, Circle, Target, Gem, ShieldCheck,
    ArrowLeftRight, Save, Eye, Settings, HelpCircle, Plus, List, LayoutGrid, SlidersHorizontal,
    Calendar, PiggyBank, Flag, Receipt, Handshake, Package, Layers, Clock, TrendingUp, TrendingDown,
    PieChart, Trash2, Pencil, Search, Bell, Menu, X, MoreVertical, ChevronLeft, ChevronRight, Check,
    Filter, Sparkles, ArrowLeft, ArrowUpRight, ArrowDownRight, Utensils, Building2, Copy, Info,
    Coffee, Fuel, Bus, Dumbbell, Scissors, Stethoscope, Glasses, GraduationCap, Baby, BookOpen,
    Ticket, Wifi, Droplet, Flame, Sofa, Hammer, Croissant, Apple, Beef, Sandwich, Truck,
    Clapperboard, Gamepad2, Percent, Cpu, Printer, HeartHandshake, Smile, FlaskConical,
} from 'lucide-react';
import { Account, formatDay, todayISO, yesterdayISO } from './store';


/* ------------------------------------------------------------------ money */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/* أرقام بالسالب: نفس التنضيف بس بيسمح بعلامة سالب في الأول */
export function cleanSigned(raw: string) {
    const latin = raw.replace(/[٠-٩]/g, (digit) => String(AR_DIGITS.indexOf(digit)))
        .replace(/[\u2212\u2013\u2014]/g, '-');
    const negative = /^-/.test(latin.trim());
    const digits = latin.replace(/[^\d.]/g, '');
    const parts = digits.split('.');
    const body = parts.length === 1 ? parts[0] : `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
    return negative ? `-${body}` : body;
}

export function cleanAmount(raw: string) {
    const latin = raw.replace(/[٠-٩]/g, (digit) => String(AR_DIGITS.indexOf(digit)));
    const stripped = latin.replace(/[^\d.]/g, '');
    const parts = stripped.split('.');
    if (parts.length === 1) return parts[0];
    return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

let AMOUNTS_HIDDEN = false;
export function setAmountsHidden(hidden: boolean) { AMOUNTS_HIDDEN = hidden; }

export function money(value: number) {
    if (AMOUNTS_HIDDEN) return '••••';
    const safe = Number.isFinite(value) ? value : 0;
    return safe.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function Amount({ value, sign }: { value: number; sign?: string }) {
    const text = money(value);
    return <span className={'w-amt' + (text.length > 9 ? ' is-long' : '')} dir="ltr">{sign ? <span className="w-sign">{sign}</span> : null}<bdi>{text}</bdi><span className="w-cur" dir="rtl">ج.م</span></span>;
}

export function formatDateAr(iso?: string) {
    if (!iso || iso.length < 10) return iso || '';
    const parts = iso.split('-');
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const index = Number(parts[1]) - 1;
    return `${Number(parts[2])} ${months[index] || ''} ${parts[0]}`;
}

export function accountName(wallet: any, id?: string) {
    const found = wallet.accounts.filter((account: Account) => account.id === id)[0];
    return found ? found.name : 'حساب محذوف';
}

export function dayLabel(date: string) {
    if (date === todayISO()) return 'النهاردة';
    if (date === yesterdayISO()) return 'امبارح';
    return formatDay(date);
}

/* ------------------------------------------------------------------ icons */
const ICONS: Record<string, any> = {
    cash: Banknote, card: CreditCard, bank: Landmark, phone: Smartphone, signal: Signal,
    dish: SatelliteDish, globe: Globe, bolt: Zap, store: Store, chart: BarChart3,
    megaphone: Megaphone, coin: Coins, bag: Wallet, cart: ShoppingCart, car: Car,
    home: HomeIcon, plane: Plane, gift: Gift, briefcase: Briefcase, wallet: Wallet,
    pill: Pill, film: Film, shirt: Shirt, tools: Wrench, dot: Circle, target: Target,
    gem: Gem, shield: ShieldCheck, exchange: ArrowLeftRight, save: Save, eye: Eye,
    gear: Settings, help: HelpCircle, plus: Plus, list: List, grid: LayoutGrid,
    sliders: SlidersHorizontal, calendar: Calendar, piggy: PiggyBank, flag: Flag,
    receipt: Receipt, handshake: Handshake, package: Package, layers: Layers, clock: Clock,
    trend: TrendingUp, pie: PieChart, building: Building2, utensils: Utensils, copy: Copy,
    coffee: Coffee, fuel: Fuel, bus: Bus, gym: Dumbbell, scissors: Scissors, doctor: Stethoscope,
    glasses: Glasses, school: GraduationCap, baby: Baby, book: BookOpen, ticket: Ticket, wifi: Wifi,
    water: Droplet, flame: Flame, sofa: Sofa, hammer: Hammer, bakery: Croissant, apple: Apple,
    beef: Beef, sandwich: Sandwich, truck: Truck, cinema: Clapperboard, gamepad: Gamepad2,
    percent: Percent, cpu: Cpu, printer: Printer, charity: HeartHandshake, smile: Smile,
    lab: FlaskConical,
};

const EMOJI_TO_ICON: Record<string, string> = {
    '💵': 'cash', '💳': 'card', '🏦': 'bank', '📱': 'phone', '📶': 'signal', '📡': 'dish',
    '🌐': 'globe', '⚡': 'bolt', '🏪': 'store', '📈': 'chart', '📣': 'megaphone', '🪙': 'coin',
    '💰': 'bag', '🛒': 'cart', '🚗': 'car', '🏠': 'home', '✈️': 'plane', '🎁': 'gift',
    '💼': 'briefcase', '👛': 'wallet', '🟠': 'phone', '💠': 'globe', '🍽': 'utensils',
    '💊': 'pill', '🎬': 'film', '👕': 'shirt', '🧰': 'tools', '•': 'dot', '⇄': 'exchange',
    '📊': 'chart', '🎯': 'target', '🛍': 'bag',
};

export function iconKey(value?: string) {
    if (!value) return 'wallet';
    if (ICONS[value]) return value;
    return EMOJI_TO_ICON[value] || 'wallet';
}

export function Icon({ name, size = 20, stroke = 1.9 }: { name?: string; size?: number; stroke?: number }) {
    const Glyph = ICONS[iconKey(name)] || Wallet;
    return <Glyph size={size} strokeWidth={stroke} aria-hidden="true" />;
}

export const ICON_CHOICES = [
    'cash', 'card', 'bank', 'phone', 'signal', 'dish', 'globe', 'bolt', 'store', 'chart',
    'megaphone', 'coin', 'bag', 'cart', 'car', 'home', 'plane', 'gift', 'briefcase', 'wallet',
];

const DEFAULT_ICONS: Record<string, string> = {
    cash: 'cash', card: 'card', invest: 'chart', 'ads-center': 'megaphone', 'ads-lala': 'megaphone', fawry: 'exchange',
};

const ACCOUNT_COLORS: Record<string, string> = {
    cash: '#22c55e', card: '#38bdf8', invest: '#a78bfa',
    'ads-center': '#fbbf24', 'ads-lala': '#f472b6', fawry: '#22d3ee',
};

export const PALETTE = [
    '#22c55e', '#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#22d3ee',
    '#fb923c', '#f87171', '#94a3b8', '#84cc16', '#e60000', '#00a651',
    '#ff7900', '#6f2c91', '#0ea5e9', '#0b3d91', '#00b3a4', '#f0b90b',
];

const WALLET_PRESETS: { keys: string[]; color: string; icon: string }[] = [
    { keys: ['فودافون', 'vodafone'], color: '#e60000', icon: 'phone' },
    { keys: ['اتصالات', 'etisalat'], color: '#00a651', icon: 'phone' },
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

export function suggestFor(name: string) {
    const text = (name || '').trim().toLowerCase();
    if (!text) return null;
    for (let i = 0; i < WALLET_PRESETS.length; i += 1) {
        const preset = WALLET_PRESETS[i];
        if (preset.keys.some((key) => text.indexOf(key) !== -1)) return preset;
    }
    return null;
}

function hashOf(text: string) {
    let sum = 0;
    for (let i = 0; i < text.length; i += 1) sum = (sum * 31 + text.charCodeAt(i)) % 9973;
    return sum;
}

export const FALLBACK_COLORS = ['#fb923c', '#38bdf8', '#a78bfa', '#4ade80', '#f472b6', '#facc15', '#22d3ee', '#94a3b8'];

export function accountIcon(account: Account, icons?: Record<string, string>) {
    if (icons && icons[account.id]) return icons[account.id];
    const suggestion = suggestFor(account.name);
    if (suggestion) return suggestion.icon;
    return DEFAULT_ICONS[account.id] || 'wallet';
}

export function accountColor(account: Account) {
    if (account.color) return account.color;
    return ACCOUNT_COLORS[account.id] || FALLBACK_COLORS[hashOf(account.id) % FALLBACK_COLORS.length];
}

export const CAT_STYLE: Record<string, { icon: string; color: string }> = {
    'أكل وشرب': { icon: 'utensils', color: '#fb7185' },
    'مواصلات': { icon: 'car', color: '#38bdf8' },
    'بيت': { icon: 'home', color: '#a78bfa' },
    'شغل': { icon: 'briefcase', color: '#4ade80' },
    'صحة': { icon: 'pill', color: '#c084fc' },
    'ترفيه': { icon: 'film', color: '#facc15' },
    'ملابس': { icon: 'shirt', color: '#22d3ee' },
    'تانية': { icon: 'dot', color: '#94a3b8' },
    'راتب': { icon: 'bag', color: '#4ade80' },
    'إعلانات': { icon: 'megaphone', color: '#fb923c' },
    'شغل حر': { icon: 'tools', color: '#38bdf8' },
    'استثمار': { icon: 'chart', color: '#a78bfa' },
    'هدية': { icon: 'gift', color: '#f472b6' },
};

/* ------------------------------------------------------- expense categories */
export type CatGroup = { group: string; items: { name: string; icon: string; color: string }[] };

export const CAT_GROUPS: CatGroup[] = [
    { group: 'أكل وشرب', items: [
        { name: 'مطاعم', icon: 'utensils', color: '#fb7185' },
        { name: 'قهوة', icon: 'coffee', color: '#f0b90b' },
        { name: 'مشروبات', icon: 'coffee', color: '#fbbf24' },
        { name: 'وجبات سريعة', icon: 'sandwich', color: '#facc15' },
        { name: 'دليفري', icon: 'package', color: '#f472b6' },
        { name: 'سوبر ماركت', icon: 'cart', color: '#22c55e' },
        { name: 'خضار وفاكهة', icon: 'apple', color: '#84cc16' },
        { name: 'لحوم', icon: 'beef', color: '#f87171' },
        { name: 'مخبوزات', icon: 'bakery', color: '#fb923c' },
        { name: 'حلويات', icon: 'bakery', color: '#e879f9' },
        { name: 'أكل وشرب', icon: 'utensils', color: '#fb7185' },
    ] },
    { group: 'مواصلات', items: [
        { name: 'مواصلات', icon: 'car', color: '#38bdf8' },
        { name: 'بنزين', icon: 'fuel', color: '#38bdf8' },
        { name: 'تاكسي/أوبر', icon: 'car', color: '#60a5fa' },
        { name: 'شحن', icon: 'truck', color: '#38bdf8' },
        { name: 'سفر', icon: 'plane', color: '#38bdf8' },
        { name: 'صيانة عربية', icon: 'tools', color: '#94a3b8' },
        { name: 'مواصلات عامة', icon: 'bus', color: '#22d3ee' },
        { name: 'ترخيص', icon: 'receipt', color: '#fbbf24' },
        { name: 'مخالفات', icon: 'flag', color: '#f87171' },
    ] },
    { group: 'فواتير وبيت', items: [
        { name: 'كهربا', icon: 'bolt', color: '#facc15' },
        { name: 'مايه', icon: 'water', color: '#38bdf8' },
        { name: 'غاز', icon: 'flame', color: '#fb923c' },
        { name: 'إنترنت المنزل', icon: 'wifi', color: '#0ea5e9' },
        { name: 'اتصالات', icon: 'phone', color: '#38bdf8' },
        { name: 'إيجار', icon: 'home', color: '#a78bfa' },
        { name: 'صيانة', icon: 'hammer', color: '#94a3b8' },
        { name: 'أثاث', icon: 'sofa', color: '#c084fc' },
        { name: 'أدوات منزلية', icon: 'store', color: '#22d3ee' },
        { name: 'بيت', icon: 'home', color: '#a78bfa' },
    ] },
    { group: 'صحة', items: [
        { name: 'صحة', icon: 'pill', color: '#c084fc' },
        { name: 'أدوية', icon: 'pill', color: '#c084fc' },
        { name: 'تأمين', icon: 'shield', color: '#38bdf8' },
        { name: 'جيم', icon: 'gym', color: '#4ade80' },
        { name: 'دكتور', icon: 'doctor', color: '#818cf8' },
        { name: 'تحاليل', icon: 'lab', color: '#a78bfa' },
        { name: 'أسنان', icon: 'smile', color: '#22d3ee' },
        { name: 'نظارة', icon: 'glasses', color: '#38bdf8' },
        { name: 'تأمين صحي', icon: 'shield', color: '#4ade80' },
    ] },
    { group: 'تسوق', items: [
        { name: 'ملابس', icon: 'shirt', color: '#22d3ee' },
        { name: 'أحذية', icon: 'shirt', color: '#38bdf8' },
        { name: 'إلكترونيات', icon: 'cpu', color: '#818cf8' },
        { name: 'أجهزة', icon: 'cpu', color: '#60a5fa' },
        { name: 'مستلزمات', icon: 'store', color: '#22d3ee' },
        { name: 'لبس', icon: 'shirt', color: '#22d3ee' },
        { name: 'عطور', icon: 'sparkles', color: '#e879f9' },
        { name: 'حلاقة', icon: 'scissors', color: '#f472b6' },
        { name: 'موبايل', icon: 'phone', color: '#38bdf8' },
        { name: 'اشتراكات', icon: 'layers', color: '#a78bfa' },
    ] },
    { group: 'ترفيه', items: [
        { name: 'خروجات', icon: 'gamepad', color: '#a78bfa' },
        { name: 'سينما', icon: 'cinema', color: '#f472b6' },
        { name: 'ترفيه', icon: 'film', color: '#facc15' },
        { name: 'كتب', icon: 'book', color: '#fbbf24' },
        { name: 'ألعاب', icon: 'gamepad', color: '#818cf8' },
        { name: 'هوايات', icon: 'sparkles', color: '#c084fc' },
    ] },
    { group: 'تعليم وعمل', items: [
        { name: 'تعليم', icon: 'school', color: '#60a5fa' },
        { name: 'دورات', icon: 'book', color: '#a78bfa' },
        { name: 'كتب دراسية', icon: 'book', color: '#fbbf24' },
        { name: 'شغل', icon: 'briefcase', color: '#4ade80' },
        { name: 'معدات', icon: 'wrench', color: '#60a5fa' },
        { name: 'مطبوعات', icon: 'printer', color: '#94a3b8' },
        { name: 'برامج', icon: 'cpu', color: '#818cf8' },
        { name: 'مدرسة', icon: 'school', color: '#60a5fa' },
        { name: 'دروس', icon: 'book', color: '#a78bfa' },
    ] },
    { group: 'أسرة وهدايا', items: [
        { name: 'أسرة', icon: 'baby', color: '#f472b6' },
        { name: 'أطفال', icon: 'baby', color: '#f472b6' },
        { name: 'هدايا', icon: 'gift', color: '#e879f9' },
        { name: 'صدقة وزكاة', icon: 'charity', color: '#4ade80' },
        { name: 'مناسبات', icon: 'ticket', color: '#fbbf24' },
    ] },
    { group: 'مالية', items: [
        { name: 'أقساط', icon: 'calendar', color: '#4ade80' },
        { name: 'قروض', icon: 'bank', color: '#f87171' },
        { name: 'ضرائب', icon: 'percent', color: '#fbbf24' },
        { name: 'استثمار', icon: 'chart', color: '#a78bfa' },
        { name: 'تحويلات', icon: 'exchange', color: '#22d3ee' },
    ] },
    { group: 'تانية', items: [
        { name: 'طوارئ', icon: 'flag', color: '#f87171' },
        { name: 'متنوع', icon: 'dot', color: '#94a3b8' },
        { name: 'تانية', icon: 'dot', color: '#94a3b8' },
    ] },
];

CAT_GROUPS.forEach((g) => g.items.forEach((item) => { CAT_STYLE[item.name] = { icon: item.icon, color: item.color }; }));

export const EXPENSE_CAT_NAMES = CAT_GROUPS.reduce<string[]>((all, g) => all.concat(g.items.map((i) => i.name)), []);

export const CAT_KEYWORDS: [string[], string][] = [
    [['بنزين', 'سولار', 'وقود', 'محطة', 'تعمير'], 'بنزين'],
    [['صيدلية', 'دوا', 'دواء', 'أدوية', 'فارما'], 'أدوية'],
    [['دكتور', 'طبيب', 'عيادة', 'كشف'], 'دكتور'],
    [['تحاليل', 'معمل', 'أشعة'], 'تحاليل'],
    [['أسنان', 'ضرس', 'سنان'], 'أسنان'],
    [['نظارة', 'نضارة', 'عدسات'], 'نظارة'],
    [['قهوة', 'كافيه', 'كوفي', 'نسكافيه', 'ستاربكس'], 'قهوة'],
    [['سوبر ماركت', 'سوق', 'بقالة', 'كارفور', 'هايبر'], 'سوبر ماركت'],
    [['خضار', 'فاكهة', 'فكهاني', 'خضرجي'], 'خضار وفاكهة'],
    [['لحمة', 'لحوم', 'جزار', 'فراخ', 'سمك'], 'لحوم'],
    [['عيش', 'مخبوزات', 'فينو', 'خبز'], 'مخبوزات'],
    [['دليفري', 'طلبات', 'أوردر'], 'دليفري'],
    [['مطعم', 'عشاء', 'غدا', 'فطار'], 'مطاعم'],
    [['وجبات سريعة', 'برجر', 'بيتزا', 'شاورما', 'كنتاكي'], 'وجبات سريعة'],
    [['إيجار', 'شقة'], 'إيجار'],
    [['كهربا', 'كهرباء', 'نور', 'عداد'], 'كهربا'],
    [['مايه', 'مياه'], 'مايه'],
    [['غاز', 'أنبوبة', 'انبوبة'], 'غاز'],
    [['نت', 'إنترنت', 'انترنت', 'واي فاي', 'راوتر'], 'إنترنت المنزل'],
    [['صيانة', 'تصليح', 'سباك', 'كهربائي', 'نجار'], 'صيانة'],
    [['أثاث', 'كنبة', 'سرير', 'تكييف'], 'أثاث'],
    [['أوبر', 'تاكسي', 'كريم'], 'تاكسي/أوبر'],
    [['ميكروباص', 'أتوبيس', 'مترو', 'تذكرة', 'مواصلة'], 'مواصلات عامة'],
    [['ترخيص', 'رخصة'], 'ترخيص'],
    [['مخالفة', 'مخالفات', 'غرامة'], 'مخالفات'],
    [['جيم', 'نادي', 'رياضة', 'تمرين'], 'جيم'],
    [['حلاق', 'حلاقة'], 'حلاقة'],
    [['عطر', 'برفان', 'عطور'], 'عطور'],
    [['هدية', 'هدايا'], 'هدايا'],
    [['مدرسة'], 'مدرسة'],
    [['درس', 'دروس', 'كورس', 'سنتر'], 'دروس'],
    [['سفر', 'طيران', 'فندق', 'رحلة'], 'سفر'],
    [['سينما', 'فيلم'], 'سينما'],
    [['خروجة', 'خروجات', 'فسحة'], 'خروجات'],
    [['كتاب', 'كتب'], 'كتب'],
    [['اشتراك', 'نتفليكس', 'سبوتيفاي', 'يوتيوب'], 'اشتراكات'],
    [['قسط', 'أقساط', 'اقساط'], 'أقساط'],
    [['قرض', 'قروض', 'سلفة'], 'قروض'],
    [['ضريبة', 'ضرائب'], 'ضرائب'],
    [['تأمين', 'بوليصة'], 'تأمين'],
    [['زكاة', 'صدقة', 'تبرع'], 'صدقة وزكاة'],
    [['شحن', 'توصيل', 'نقل'], 'شحن'],
    [['طباعة', 'مطبوعات', 'بنر'], 'مطبوعات'],
    [['طوارئ', 'حادث'], 'طوارئ'],
    [['لبس', 'هدوم', 'ملابس', 'جزمة', 'قميص'], 'لبس'],
    [['موبايل', 'رصيد', 'كارت شحن'], 'موبايل'],
    [['طفل', 'أطفال', 'اطفال', 'بيبي'], 'أطفال'],
];

export function loadCustomCats(): string[] {
    try {
        const raw = localStorage.getItem('w1.customCats');
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list.filter((item) => typeof item === 'string' && item.trim()) : [];
    } catch (e) { return []; }
}

export function saveCustomCat(name: string) {
    const clean = (name || '').trim();
    if (!clean) return;
    const list = loadCustomCats();
    if (list.indexOf(clean) < 0) {
        list.push(clean);
        try { localStorage.setItem('w1.customCats', JSON.stringify(list)); } catch (e) { /* ignore */ }
    }
}

export function suggestCat(text: string) {
    const value = (text || '').trim();
    if (value.length < 2) return '';
    const custom = loadCustomCats();
    for (let k = 0; k < custom.length; k += 1) {
        if (custom[k].length > 1 && value.indexOf(custom[k]) >= 0) return custom[k];
    }
    for (let i = 0; i < CAT_KEYWORDS.length; i += 1) {
        const words = CAT_KEYWORDS[i][0];
        for (let j = 0; j < words.length; j += 1) {
            if (value.indexOf(words[j]) >= 0) return CAT_KEYWORDS[i][1];
        }
    }
    return '';
}


/* --------------------------------------------------- category registry (w1.cats) */
export type CatRec = { id: string; name: string; group?: string; custom?: boolean; icon?: string; color?: string };

export function readRegistry(): CatRec[] {
    try {
        const raw = window.localStorage.getItem('w1.cats');
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list.filter((item: any) => item && item.id && item.name) : [];
    } catch (e) { return []; }
}

export function writeRegistry(list: CatRec[]) {
    try { window.localStorage.setItem('w1.cats', JSON.stringify(list)); } catch (e) { /* ignore */ }
}

export function findCatById(id?: string): CatRec | null {
    if (!id) return null;
    return readRegistry().filter((item) => item.id === id)[0] || null;
}

export function findCatByName(name: string): CatRec | null {
    if (!name) return null;
    return readRegistry().filter((item) => item.name === name)[0] || null;
}

export function ensureCat(name: string, icon?: string, color?: string): CatRec | null {
    const clean = (name || '').trim();
    if (!clean) return null;
    const list = readRegistry();
    const found = list.filter((item) => item.name === clean)[0];
    if (found) return found;
    let n = 1;
    const used = new Set(list.map((item) => item.id));
    while (used.has('u-' + n)) n += 1;
    const created: CatRec = { id: 'u-' + n, name: clean, group: 'مخصصة', custom: true, icon: icon || 'sparkles', color: color || PALETTE[n % PALETTE.length] };
    writeRegistry(list.concat([created]));
    const legacy = loadCustomCats();
    if (legacy.indexOf(clean) < 0) {
        try { window.localStorage.setItem('w1.customCats', JSON.stringify(legacy.concat([clean]))); } catch (e) { /* ignore */ }
    }
    return created;
}

export function updateCat(id: string, patch: Partial<CatRec>) {
    const target = readRegistry().filter((item) => item.id === id)[0];
    const list = readRegistry().map((item) => (item.id === id ? { ...item, ...patch } : item));
    writeRegistry(list);
    if (target && patch.name) {
        try {
            const legacy = loadCustomCats().map((name) => (name === target.name ? String(patch.name) : name));
            window.localStorage.setItem('w1.customCats', JSON.stringify(legacy));
        } catch (e) { /* ignore */ }
    }
}

export function removeCat(id: string) {
    const target = findCatById(id);
    writeRegistry(readRegistry().filter((item) => item.id !== id));
    if (target) {
        try { window.localStorage.setItem('w1.customCats', JSON.stringify(loadCustomCats().filter((name) => name !== target.name))); } catch (e) { /* ignore */ }
    }
}

/** اسم الفئة الحالي — بيرجع الاسم الجديد لو الفئة اتعدلت، معتمد على رقم الفئة */
export function catName(tx: any): string {
    if (!tx || typeof tx !== 'object') return '';
    const rec = findCatById(tx.cid);
    if (rec) return rec.name;
    return String(tx.c || '');
}

export function catStyle(name?: string) {
    const key = name || 'تانية';
    if (CAT_STYLE[key]) return CAT_STYLE[key];
    const rec = findCatByName(key);
    if (rec && (rec.icon || rec.color)) return { icon: rec.icon || 'sparkles', color: rec.color || FALLBACK_COLORS[hashOf(key) % FALLBACK_COLORS.length] };
    return { icon: 'sparkles', color: FALLBACK_COLORS[hashOf(key) % FALLBACK_COLORS.length] };
}

/* ------------------------------------------------------------------ atoms */
export function ScreenHead({ title, icon, onBack, right }: { title: string; icon?: string; onBack?: () => void; right?: React.ReactNode }) {
    return <div className="w-head">
        <div className="w-head-title">{icon ? <span className="w-head-icon" aria-hidden="true"><Icon name={icon} size={20} /></span> : null}<h1>{title}</h1></div>
        {onBack ? <button type="button" className="w-ico-btn" onClick={onBack} aria-label="رجوع"><ChevronLeft size={22} /></button> : <span className="w-ico-ghost" />}
    </div>;
}

export function Card({ children, className = '', style }: { children?: React.ReactNode; className?: string; style?: React.CSSProperties }) {
    return <div className={`w-card ${className}`} style={style}>{children}</div>;
}

export function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
    return <div className="w-section-head"><h2>{title}</h2>{action || null}</div>;
}

export function Pill({ children, tone = 'green', onClick }: { children: React.ReactNode; tone?: string; onClick?: () => void }) {
    return <button type="button" className={`w-pill is-${tone}`} onClick={onClick}>{children}</button>;
}

export function Bar({ share, color, height = 8 }: { share: number; color: string; height?: number }) {
    return <span className="w-bar-track" style={{ height }}><span className="w-bar-fill" style={{ width: `${Math.min(Math.max(share, 1.5), 100)}%`, background: color }} /></span>;
}

export function Empty({ icon, title, note }: { icon: string; title: string; note?: string }) {
    return <div className="w-empty">
        <span className="w-empty-ico" aria-hidden="true"><Icon name={icon} size={26} /></span>
        <strong>{title}</strong>
        {note ? <span>{note}</span> : null}
    </div>;
}

export function Btn({ children, variant = 'primary', onClick, className = '', type = 'button' }: { children: React.ReactNode; variant?: string; onClick?: () => void; className?: string; type?: 'button' | 'submit' }) {
    return <button type={type} className={`w-btn is-${variant} ${className}`} onClick={onClick}>{children}</button>;
}

export function Field({ label, value, onChange, type, ltr, placeholder, noFill, signed }: { label: string; value: string; onChange: (value: string) => void; type?: string; ltr?: boolean; placeholder?: string; noFill?: boolean; signed?: boolean }) {
    const id = React.useMemo(() => `f-${Math.random().toString(36).slice(2, 8)}`, []);
    /* noFill: يمنع المتصفح/الـWebView إنه يعبّي الحقل أوتوماتيك بإيميل أو باسورد قديم */
    const auto = noFill ? (type === 'password' ? 'new-password' : 'off') : undefined;
    /* signed: كيبورد أرقام فيه سالب (number + decimal) — بيتكتب بالسالب عادي من غير أي زرار */
    if (signed) {
        return <label className="w-field" htmlFor={id}>
            <span className="w-field-label">{label}</span>
            <input id={id} className="w-input" type="number" inputMode="decimal" step="any" dir="ltr" placeholder={placeholder}
                defaultValue={value} onChange={(event) => onChange(event.target.value)} />
        </label>;
    }
    return <label className="w-field" htmlFor={id}>
        <span className="w-field-label">{label}</span>
        <input id={id} className="w-input" type={type || 'text'} dir={ltr ? 'ltr' : undefined} placeholder={placeholder}
            autoComplete={auto} autoCorrect={noFill ? 'off' : undefined} autoCapitalize={noFill ? 'none' : undefined}
            spellCheck={noFill ? false : undefined} name={noFill ? id : undefined}
            value={value} onChange={(event) => onChange(event.target.value)} />
    </label>;
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    return <label className="w-field">
        <span className="w-field-label">{label}</span>
        <input className="w-input" type="date" dir="ltr" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>;
}

export function Chips({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
    return <div className="w-seg">
        {options.map((option) => <button key={option.value} type="button"
            className={`w-seg-item${value === option.value ? ' is-on' : ''}`}
            onClick={() => onChange(option.value)}>{option.label}</button>)}
    </div>;
}

export function AccountChips({ wallet, value, onChange }: { wallet: any; value: string; onChange: (value: string) => void }) {
    return <div className="w-chip-wrap">
        {wallet.accounts.map((account: Account) => <button key={account.id} type="button"
            className={`w-chip${value === account.id ? ' is-on' : ''}`}
            style={{ '--acc': accountColor(account) } as React.CSSProperties}
            onClick={() => onChange(account.id)}>
            <span className="w-chip-ico" aria-hidden="true"><Icon name={accountIcon(account, wallet.icons)} size={15} /></span>
            {account.name}
        </button>)}
    </div>;
}

export function CatPicker({ options, value, onChange }: { options: string[]; value: string; onChange: (value: string) => void }) {
    const [query, setQuery] = useState('');
    const [tick, setTick] = useState(0);
    const [editing, setEditing] = useState<CatRec | null>(null);
    const [draft, setDraft] = useState({ name: '', icon: 'sparkles', color: '#22d3ee' });
    const needle = query.trim();
    const registry = readRegistry();
    const visible = needle ? options.filter((name) => name.indexOf(needle) >= 0) : options;
    const grouped = CAT_GROUPS.map((g) => ({ group: g.group, items: g.items.filter((item) => visible.indexOf(item.name) >= 0) }))
        .filter((g) => g.items.length > 0);
    const loose = visible.filter((name) => !CAT_GROUPS.some((g) => g.items.some((item) => item.name === name)))
        .map((name) => {
            const rec = registry.filter((item) => item.name === name)[0];
            const look = catStyle(name);
            return { name, icon: look.icon, color: look.color, rec };
        });

    const startEdit = (name: string) => {
        const rec = findCatByName(name);
        const look = catStyle(name);
        setEditing(rec || { id: '', name, group: 'مخصصة', custom: true });
        setDraft({ name, icon: (rec && rec.icon) || look.icon, color: (rec && rec.color) || look.color });
    };
    const saveEdit = () => {
        if (!draft.name.trim()) return;
        if (editing && editing.id) updateCat(editing.id, { name: draft.name.trim(), icon: draft.icon, color: draft.color });
        else ensureCat(draft.name.trim(), draft.icon, draft.color);
        setEditing(null);
        setTick(tick + 1);
    };
    const removeCustom = (name: string) => {
        if (!window.confirm('تحذف فئة «' + name + '» من القايمة؟ الحركات القديمة بتفضل زي ما هي.')) return;
        const rec = findCatByName(name);
        if (rec) removeCat(rec.id);
        setTick(tick + 1);
        if (value === name) onChange('');
    };

    const ordered = grouped.reduce<{ name: string; icon: string; color: string; rec?: CatRec }[]>((all, g) => all.concat(g.items.map((item) => ({
        name: item.name, icon: item.icon, color: item.color, rec: registry.filter((r) => r.name === item.name)[0],
    }))), []).concat(loose);

    const tile = (item: { name: string; icon: string; color: string; rec?: CatRec }) => {
        const custom = (!!item.rec && item.rec.custom === true) || loadCustomCats().indexOf(item.name) >= 0;
        return <span key={item.name + tick} className={'w-cat-wrap' + (custom ? ' is-custom' : '')}>
            <button type="button"
                className={'w-cat-tile' + (value === item.name ? ' is-on' : '')}
                style={{ '--cat': item.color } as React.CSSProperties}
                onClick={() => onChange(item.name)}>
                <span className="w-cat-tile-ico" aria-hidden="true"><Icon name={item.icon} size={15} /></span>
                <span>{item.name}</span>
            </button>
            {custom ? <span className="w-cat-tools">
                <button type="button" className="w-cat-mini" aria-label={'تعديل ' + item.name} onClick={() => startEdit(item.name)}>&#9998;</button>
                <button type="button" className="w-cat-mini is-del" aria-label={'حذف ' + item.name} onClick={() => removeCustom(item.name)}>&times;</button>
            </span> : null}
        </span>;
    };

    return <div className="w-cat-groups">
        <input className="w-input w-cat-search" type="search" placeholder="دوّر على فئة… (مثال: بنزين)" value={query} onChange={(event) => setQuery(event.target.value)} />
        {editing ? <div className="w-cat-editor">
            <span className="w-field-label">تعديل فئة «{editing.name}»</span>
            <input className="w-input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="اسم الفئة" />
            <div className="w-icon-grid">
                {ICON_CHOICES.map((key) => <button key={key} type="button"
                    className={'w-icon-cell' + (draft.icon === key ? ' is-on' : '')} aria-label="أيقونة"
                    onClick={() => setDraft({ ...draft, icon: key })}><Icon name={key} size={17} /></button>)}
            </div>
            <div className="w-swatches">
                {PALETTE.map((color) => <button key={color} type="button" className="w-swatch" aria-label={'لون ' + color}
                    aria-pressed={draft.color === color} style={{ background: color }}
                    onClick={() => setDraft({ ...draft, color })} />)}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={saveEdit}>احفظ التعديل</Btn>
                <Btn variant="ghost" onClick={() => setEditing(null)}>إلغاء</Btn>
            </div>
            <span className="w-field-label">الحركات القديمة هتفضل مربوطة بنفس الفئة.</span>
        </div> : null}
        <div className="w-cat-grid is-dense">
            {ordered.map(tile)}
        </div>
        {visible.length === 0 ? <span className="w-field-label">مفيش فئة بالاسم ده — اكتبها في «اسم الصرف» وهيضاف لوحده.</span> : null}
    </div>;
}

const ICON_WORDS: Record<string, string> = {
    cash: 'كاش فلوس نقدي', card: 'كارت بطاقة', bank: 'بنك حساب', phone: 'موبايل تليفون', signal: 'شبكة خط',
    dish: 'دش انترنت', globe: 'نت موقع', bolt: 'انستاباي كهربا', store: 'متجر محل', chart: 'استثمار رسم',
    megaphone: 'اعلانات تسويق', coin: 'عملات ذهب', cart: 'سوبر ماركت مشتريات', car: 'عربية مواصلات',
    home: 'بيت منزل', plane: 'سفر طيران', gift: 'هدية', briefcase: 'شغل عمل', wallet: 'محفظة', piggy: 'توفير',
    shield: 'تأمين حماية', gem: 'استثمار كريم', target: 'هدف', handshake: 'اتفاق قرض',
};

export function IconPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    const [query, setQuery] = useState('');
    const needle = query.trim();
    const list = needle ? ICON_CHOICES.filter((key) => (ICON_WORDS[key] || key).indexOf(needle) >= 0) : ICON_CHOICES;
    return <div className="w-field">
        <span className="w-field-label">أيقونة الحساب</span>
        <input className="w-input" type="search" placeholder="دوّر على أيقونة… (مثال: بنك)" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="w-icon-grid">
            {list.map((item) => <button key={item} type="button"
                className={`w-icon-cell${value === item ? ' is-on' : ''}`}
                aria-label="أيقونة" aria-pressed={value === item}
                onClick={() => onChange(item)}><Icon name={item} size={19} /></button>)}
        </div>
        {list.length === 0 ? <span className="w-field-label">مفيش أيقونة بالاسم ده.</span> : null}
    </div>;
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return <div className="w-field">
        <span className="w-field-label">لون الحساب</span>
        <div className="w-swatches">
            {PALETTE.map((item) => <button key={item} type="button"
                className="w-swatch" aria-label={`لون ${item}`} aria-pressed={value === item}
                style={{ background: item }} onClick={() => onChange(item)} />)}
        </div>
    </div>;
}

/* ------------------------------------------------------------------ tx rows */
export function TxRow({ wallet, tx, onOpen }: { wallet: any; tx: any; onOpen?: () => void }) {
    const title = tx.t === 'tr' ? 'تحويل' : (catName(tx) || (tx.t === 'in' ? 'دخل' : 'مصروف'));
    const detail = tx.t === 'tr'
        ? `${accountName(wallet, tx.a)} ← ${accountName(wallet, tx.to)}`
        : accountName(wallet, tx.a);
    const look = tx.t === 'tr' ? { icon: 'exchange', color: '#a78bfa' } : catStyle(catName(tx));
    const tone = tx.t === 'in' ? 'is-in' : tx.t === 'tr' ? 'is-tr' : 'is-out';
    return <div className="w-tx" role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined}
        onClick={onOpen} onKeyDown={onOpen ? (event) => { if (event.key === 'Enter') onOpen(); } : undefined}>
        <span className={`w-tx-ico ${tone}`} style={{ '--cat': look.color } as React.CSSProperties} aria-hidden="true">
            <Icon name={look.icon} size={18} />
        </span>
        <span className="w-tx-text">
            <span className="w-tx-title">{title}</span>
            <span className="w-tx-sub">{detail} · {dayLabel(tx.d)}{tx.n ? ` · ${tx.n}` : ''}</span>
        </span>
        <span className={`w-tx-amt ${tone}`}>
            <Amount value={tx.amt} sign={tx.t === 'in' ? '+' : tx.t === 'out' ? '−' : ''} />
        </span>
    </div>;
}

export function TxList({ wallet, txs, onOpen }: { wallet: any; txs: any[]; onOpen?: (id: string) => void }) {
    return <div className="w-tx-list">
        {txs.map((tx) => <TxRow key={tx.id} wallet={wallet} tx={tx}
            onOpen={onOpen ? () => onOpen(tx.id) : undefined} />)}
    </div>;
}

/* ------------------------------------------------------------------ charts */
let chartLib: any = null;
async function loadChart() {
    if (!chartLib) {
        const mod: any = await import('chart.js/auto');
        const Ctor = mod.default || mod.Chart;
        Ctor.defaults.font.family = "'Inter','Cairo',system-ui,-apple-system,Tahoma,sans-serif";
        Ctor.defaults.font.size = 11;
        Ctor.defaults.color = '#93a7c4';
        chartLib = Ctor;
    }
    return chartLib;
}

export function LineChart({ labels, values, color = '#22e07a', height = 170 }: { labels: string[]; values: number[]; color?: string; height?: number }) {
    const ref = useRef<HTMLCanvasElement | null>(null);
    const chart = useRef<any>(null);
    const [ready, setReady] = useState(false);
    useEffect(() => {
        let dead = false;
        (async () => {
            const ChartCtor = await loadChart();
            if (dead || !ref.current) return;
            const ctx = ref.current.getContext('2d');
            const grad = ctx ? ctx.createLinearGradient(0, 0, 0, height) : null;
            if (grad) { grad.addColorStop(0, `${color}66`); grad.addColorStop(1, `${color}00`); }
            const data = {
                labels,
                datasets: [{
                    data: values, borderColor: color, borderWidth: 2.4, tension: 0.42,
                    fill: true, backgroundColor: grad || `${color}33`,
                    pointRadius: 0, pointHoverRadius: 4, pointBackgroundColor: color,
                }],
            };
            if (chart.current) { chart.current.data = data as any; chart.current.update('none'); setReady(true); return; }
            chart.current = new ChartCtor(ref.current, {
                type: 'line',
                data: data as any,
                options: {
                    responsive: true, maintainAspectRatio: false, animation: false,
                    plugins: { legend: { display: false }, tooltip: { enabled: false } },
                    scales: {
                        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 18, font: { size: 10 } } },
                        y: { grid: { color: 'rgba(255,255,255,0.05)' }, border: { display: false }, ticks: { maxTicksLimit: 4, font: { size: 10 }, callback: (v: any) => Number(v).toLocaleString('en-US') } },
                    },
                },
            });
        })();
        return () => { dead = true; if (chart.current) { chart.current.destroy(); chart.current = null; } };
    }, [JSON.stringify(values), JSON.stringify(labels), color]);
    return <div className="w-chart-box" style={{ height }}>
        {ready ? null : <span className="w-chart-skel" aria-hidden="true" />}
        <canvas ref={ref} />
    </div>;
}

export function Ring({ segments, size = 118, center, label }: { segments: { value: number; color: string }[]; size?: number; center?: string; label?: string }) {
    const total = segments.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
    let acc = 0;
    const stops = (total > 0 ? segments : [{ value: 1, color: 'rgba(255,255,255,0.12)' }]).map((item) => {
        const from = (acc / (total || 1)) * 100;
        acc += Number(item.value) || 0;
        const to = (acc / (total || 1)) * 100;
        return `${item.color} ${from}% ${to}%`;
    }).join(', ');
    return <div className="w-ring" style={{ width: size, height: size, background: `conic-gradient(${stops})` }}>
        <span className="w-ring-hole">
            <b>{center}</b>
            {label ? <em>{label}</em> : null}
        </span>
    </div>;
}

export function Donut({ segments, size = 132, center, label }: { segments: { value: number; color: string }[]; size?: number; center?: string; label?: string }) {
    const ref = useRef<HTMLCanvasElement | null>(null);
    const chart = useRef<any>(null);
    useEffect(() => {
        let dead = false;
        (async () => {
            const ChartCtor = await loadChart();
            if (dead || !ref.current) return;
            const data = {
                labels: segments.map((s, i) => `s${i}`),
                datasets: [{ data: segments.map((s) => s.value || 0.0001), backgroundColor: segments.map((s) => s.color), borderWidth: 0, hoverOffset: 0 }],
            };
            if (chart.current) { chart.current.data = data as any; chart.current.update('none'); return; }
            chart.current = new ChartCtor(ref.current, {
                type: 'doughnut',
                data: data as any,
                options: {
                    responsive: true, maintainAspectRatio: false, animation: false, cutout: '74%',
                    plugins: { legend: { display: false }, tooltip: { enabled: false } },
                },
            });
        })();
        return () => { dead = true; if (chart.current) { chart.current.destroy(); chart.current = null; } };
    }, [JSON.stringify(segments.map((s) => [s.value, s.color]))]);
    return <div className="w-donut" style={{ width: size, height: size }}>
        <canvas ref={ref} />
        {center ? <span className="w-donut-center"><b>{center}</b>{label ? <em>{label}</em> : null}</span> : null}
    </div>;
}

/* ------------------------------------------------------------------ misc */
export function Toast({ text }: { text: string }) {
    if (!text) return null;
    return <div className="w-toast">{text}</div>;
}

export function useToast() {
    const [text, setText] = useState('');
    const timer = useRef<any>(null);
    const show = (value: string) => {
        setText(value);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setText(''), 3200);
    };
    return { text, show };
}

/* ------------------------------------------------------------------ profile */
export function resizeAvatar(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read'));
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error('decode'));
            image.onload = () => {
                try {
                    const side = Math.min(image.width, image.height);
                    const size = Math.min(256, side);
                    const sx = (image.width - side) / 2;
                    const sy = (image.height - side) / 2;
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) { resolve(String(reader.result || '')); return; }
                    ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                } catch (error) { reject(error); }
            };
            image.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
    });
}

export function ProfileEditor({ wallet, compact }: { wallet: any; compact?: boolean }) {
    const [name, setName] = useState<string>(wallet.profile ? wallet.profile.name : '');
    const [avatar, setAvatar] = useState<string>(wallet.profile ? wallet.profile.avatar : '');
    const [busy, setBusy] = useState(false);
    const [note, setNote] = useState('');
    const file = useRef<HTMLInputElement>(null);
    const dirty = name.trim() !== (wallet.profile ? wallet.profile.name : '') || avatar !== (wallet.profile ? wallet.profile.avatar : '');
    const save = () => {
        wallet.setProfile({ name: name.trim(), avatar });
        setNote('اتحفظ الاسم والصورة.');
    };
    return <div className="w-profile">
        <div className="w-profile-top">
            <button type="button" className="w-avatar w-avatar-lg" onClick={() => file.current && file.current.click()} aria-label="اختار صورة">
                {avatar ? <img src={avatar} alt="" onError={() => setAvatar('')} /> : <span>{(name.trim() || 'ح').slice(0, 1)}</span>}
            </button>
            <div className="w-profile-actions">
                <Btn variant="ghost" onClick={() => file.current && file.current.click()}>اختار صورة</Btn>
                {avatar ? <Btn variant="ghost" onClick={() => { setAvatar(''); setNote('الصورة اتشالت — احفظ عشان تتثبت.'); }}>شيل الصورة</Btn> : null}
            </div>
            <input ref={file} type="file" accept="image/*" style={{ display: 'none' }} onChange={async (event) => {
                const picked = event.target.files && event.target.files[0];
                if (!picked) return;
                setBusy(true);
                setNote('');
                try {
                    const data = await resizeAvatar(picked);
                    setAvatar(data);
                    setNote('الصورة اتصغّرت لـ٢٥٦×٢٥٦ — احفظ عشان تتثبت.');
                } catch (error) {
                    setNote('مش عرفت أقرا الصورة دي، جرّب صورة تانية.');
                } finally {
                    setBusy(false);
                    if (event.target) event.target.value = '';
                }
            }} />
        </div>
        <Field label="الاسم" value={name} onChange={setName} placeholder="اكتب اسمك (اختياري)" />
        <div className="w-profile-save">
            <Btn onClick={save} className={dirty ? '' : 'is-idle'}>{busy ? 'لحظة…' : 'حفظ'}</Btn>
            {note ? <span className="w-help">{note}</span> : null}
        </div>
    </div>;
}
