import React, { useMemo, useState } from 'react';
import { Btn, Card, Icon, ScreenHead, SectionHead } from './lib';

type W = any;

const readJson = (key: string) => {
    try {
        const raw = window.localStorage.getItem(key);
        return raw == null ? null : JSON.parse(raw);
    } catch (error) { return 'BAD'; }
};

const fmt = (date: string) => {
    if (!date) return '—';
    const value = new Date(date);
    if (isNaN(value.getTime())) return date;
    return `${value.getDate()}/${value.getMonth() + 1}/${value.getFullYear()} ${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
};

function snapshot() {
    const rows: { label: string; value: string }[] = [];
    let storage = false;
    try {
        window.localStorage.getItem('w1.accounts');
        storage = !!window.localStorage;
    } catch (error) { storage = false; }
    rows.push({ label: 'التطبيق بيقرأ من ذاكرة الجهاز؟', value: storage ? 'أيوه' : 'لأ — الذاكرة مش متاحة هنا' });

    const index = readJson('w1.index');
    const months: string[] = Array.isArray(index) ? index : [];
    rows.push({ label: 'فهرس الشهور (w1.index)', value: index == null ? 'مش موجود خالص' : `${months.length} شهر — ${months.join(' / ') || 'فاضي'}` });

    /* كل مفاتيح الشهور اللي في التخزين */
    const stored: { month: string; count: number }[] = [];
    let total = 0;
    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i) || '';
            if (key.indexOf('w1.tx.') !== 0) continue;
            const month = key.slice(6);
            const list = readJson(key);
            const count = Array.isArray(list) ? list.length : -1;
            stored.push({ month, count });
            if (count > 0) total += count;
        }
    } catch (error) { /* ignore */ }
    stored.sort((a, b) => (a.month < b.month ? 1 : -1));
    rows.push({ label: 'عدد شهور مخزنة على الجهاز', value: String(stored.length) });
    rows.push({ label: 'إجمالي الحركات المتخزنة', value: String(total) });

    const accounts = readJson('w1.accounts');
    const accs = Array.isArray(accounts) ? accounts : [];
    rows.push({ label: 'الحسابات', value: `${accs.length} — ${accs.map((a: any) => `${a.name} (${Number(a.opening) || 0})`).join(' / ') || 'مفيش'}` });

    const backup = readJson('w1.autoBackup');
    let backupCount = 0;
    let backupMonths = 0;
    if (backup && backup.payload && backup.payload.tx) {
        Object.keys(backup.payload.tx).forEach((month) => {
            if (Array.isArray(backup.payload.tx[month]) && backup.payload.tx[month].length) { backupMonths += 1; backupCount += backup.payload.tx[month].length; }
        });
    }
    rows.push({ label: 'نسخة احتياطية تلقائية (w1.autoBackup)', value: backup ? `${fmt(backup.at)} — ${backupCount} حركة في ${backupMonths} شهر` : 'مش موجودة' });

    const migrate = readJson('w1.autoBackup.migrate');
    let migrateCount = 0;
    if (migrate && migrate.payload && migrate.payload.tx) {
        Object.keys(migrate.payload.tx).forEach((month) => { if (Array.isArray(migrate.payload.tx[month])) migrateCount += migrate.payload.tx[month].length; });
    }
    rows.push({ label: 'نسخة قديمة (w1.autoBackup.migrate)', value: migrate ? `${fmt(migrate.at)} — ${migrateCount} حركة` : 'مش موجودة' });

    const clean = readJson('w1.adjustCleanup.v1');
    rows.push({ label: 'سجل التنظيف (w1.adjustCleanup.v1)', value: clean && Array.isArray(clean.rows) ? `${clean.rows.length} حركة — ${fmt(clean.at)}` : 'مش موجود' });

    const drop = readJson('w1.recover.dropAdjust.v2');
    rows.push({ label: 'آخر استرجاع للتنظيف', value: drop ? `${fmt(drop.at)} — اتشال ${drop.dropped}` : 'لسه ما اشتغلش' });
    const purge = readJson('w1.recover.purgeAdjust.v3');
    rows.push({ label: 'آخر مسح لحركات التسوية', value: purge ? `${fmt(purge.at)} — اتشال ${purge.dropped}` : 'لسه ما اشتغلش' });
    const snap = readJson('w1.recover.snapshots.v1');
    rows.push({ label: 'آخر استرجاع من نسخة', value: snap ? `${fmt(snap.at)} — رجّع ${snap.restored} ${snap.from ? '(' + snap.from + ')' : ''}` : 'لسه ما اشتغلش' });

    const session = readJson('w1.sync');
    rows.push({ label: 'حالة السحابة', value: session ? JSON.stringify(session).slice(0, 120) : 'مفيش' });

    /* الرصيد من التخزين مباشرة */
    let computed = 0;
    accs.forEach((account: any) => { computed += Number(account.opening) || 0; });
    stored.forEach((row) => {
        const list = readJson('w1.tx.' + row.month);
        if (!Array.isArray(list)) return;
        list.forEach((tx: any) => {
            const amount = Number(tx.amt) || 0;
            if (tx.t === 'in') computed += amount;
            else if (tx.t === 'out') computed -= amount;
        });
    });
    rows.push({ label: 'الإجمالي المحسوب من الملفات', value: String(Math.round(computed * 100) / 100) });

    return { rows, stored };
}

export function CheckScreen({ wallet }: { wallet: W }) {
    const [tick, setTick] = useState(0);
    const data = useMemo(() => snapshot(), [tick]);
    const copy = () => {
        const text = data.rows.map((row) => `${row.label}: ${row.value}`).join('\n')
            + '\n' + data.stored.map((row) => `${row.month}: ${row.count}`).join('\n');
        try { navigator.clipboard.writeText(text); } catch (error) { /* ignore */ }
    };

    return <>
        <ScreenHead title="فحص البيانات" icon="shield" onBack={() => { window.location.hash = '/'; }} />
        <Card>
            <div className="w-help" style={{ marginBottom: 8 }}>الشاشة دي بتقرأ اللي متخزن على الجهاز وبتعرضه بس — مش بتغيّر أي حاجة.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.rows.map((row) => <div key={row.label} style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: 6, borderBottom: '1px solid rgba(255,255,255,.06)' }}>
                    <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>{row.label}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700 }} dir="auto">{row.value}</span>
                </div>)}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <Btn variant="ghost" onClick={copy}><Icon name="copy" size={16} /> انسخ الفحص</Btn>
                <Btn variant="ghost" onClick={() => setTick(tick + 1)}>حدّث</Btn>
            </div>
        </Card>

        <Card>
            <SectionHead title="حركات كل شهر" />
            <div style={{ marginTop: 6 }}>
                {data.stored.length === 0 ? <div className="w-help">مفيش أي شهر متخزن على الجهاز.</div>
                    : data.stored.map((row) => <div className="w-list-line" key={row.month}>
                        <span className="t">{row.month}</span>
                        <span className="s">{row.count < 0 ? 'مقروء غلط' : 'حركة'}</span>
                        <span style={{ fontWeight: 800, fontSize: 12.5 }}>{row.count}</span>
                    </div>)}
            </div>
        </Card>

        <Card>
            <SectionHead title="اللي التطبيق شايفه دلوقتي" />
            <div style={{ marginTop: 6 }}>
                <div className="w-list-line"><span className="t">الإجمالي</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{Math.round((Number(wallet.total) || 0) * 100) / 100}</span></div>
                <div className="w-list-line"><span className="t">عدد الحركات في الذاكرة</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{Array.isArray(wallet.allTx) ? wallet.allTx.length : 0}</span></div>
                <div className="w-list-line"><span className="t">شهور محمّلة في التطبيق</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{wallet.months ? wallet.months.length : 0}</span></div>
            </div>
        </Card>
    </>;
}
