import React, { useEffect, useState } from 'react';
import { useSync } from './useSync';
import { syncConfigured } from './sync';
import { todayISO } from './store';
import { Btn, Card, Field, Icon, ProfileEditor, ScreenHead, SectionHead, Toast, useToast } from './lib';

type W = any;

const back = (to = '/') => { window.location.hash = to; };

/* ------------------------------------------------------------------ backup */
export function Backup({ wallet }: { wallet: W }) {
    const [paste, setPaste] = useState('');
    const [confirmRestore, setConfirmRestore] = useState(false);
    const toast = useToast();

    const doMerge = (text: string) => {
        try {
            const parsed = JSON.parse(text);
            if (!parsed || parsed.mode !== 'merge' || !parsed.tx || typeof parsed.tx !== 'object') throw new Error('bad');
            const result = wallet.mergeImport(parsed);
            toast.show(result.added
                ? `اتضافت ${result.added} حركة على «${result.account}» من غير ما أرصدة الحسابات تتغيّر.`
                : 'مفيش حركات جديدة تضيفها.');
            setPaste(''); setConfirmRestore(false);
        } catch (err) {
            toast.show('الملف مش مقروء.');
            setConfirmRestore(false);
        }
    };

    const doRestore = () => {
        try {
            const parsed = JSON.parse(paste);
            if (parsed && parsed.mode === 'merge') { doMerge(paste); return; }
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
                <Btn variant="ghost" onClick={() => { const input = document.getElementById('w-import-file') as HTMLInputElement | null; if (input) input.click(); }}>
                    <Icon name="plus" size={17} /> استورد حركات من ملف
                </Btn>
                <input id="w-import-file" type="file" accept=".json,application/json" style={{ display: 'none' }}
                    onChange={(event) => {
                        const file = event.target.files && event.target.files[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => doMerge(String(reader.result || ''));
                        reader.onerror = () => toast.show('مش عارف أقرأ الملف.');
                        reader.readAsText(file);
                        event.target.value = '';
                    }} />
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
    const [tried, setTried] = useState(false);
    const toast = useToast();
    useEffect(() => { sync.clearError(); }, []);
    const label = sync.status === 'synced' ? 'متزامن' : sync.status === 'syncing' ? 'بزامن…' : sync.status === 'pending' ? 'مستني نت' : sync.status === 'conflict' ? 'في نسخة أحدث' : sync.status === 'error' ? 'مشكلة' : 'مش داخل';

    const clear = () => {
        wallet.restoreData({ accounts: wallet.accounts, tx: {} });
        setConfirmClear(false);
        toast.show('اتمسحت كل الحركات. حساباتك زي ما هي.');
    };

    return <>
        <ScreenHead title="الإعدادات" icon="gear" onBack={() => back()} />
        <Card>
            <SectionHead title="الملف الشخصي" />
            <div style={{ marginTop: 10 }}><ProfileEditor wallet={wallet} /></div>
        </Card>
        {syncConfigured() ? <Card>
            <SectionHead title="المزامنة السحابية" />
            <div style={{ marginTop: 8 }}>
                {sync.email ? <>
                    <div className="w-kv"><dt>الحساب</dt><dd>{sync.email}</dd></div>
                    <div className="w-kv"><dt>الحالة</dt><dd style={{ color: sync.status === 'synced' ? '#7ff0b3' : '#ffd782' }}>{label}</dd></div>
                    <div className="w-kv"><dt>آخر مزامنة</dt><dd>{sync.at ? new Date(sync.at).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</dd></div>
                    {tried && sync.error ? <div className="w-help">{sync.error}</div> : null}
                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <Btn onClick={() => sync.pullForce()}>استرجاع من السحابة</Btn>
                        <Btn variant="ghost" onClick={() => sync.syncNow()}>ارفع دلوقتي</Btn>
                        <Btn variant="ghost" onClick={() => sync.leave()}>خروج</Btn>
                    </div>
                </> : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Field label="الإيميل" value={mail} onChange={setMail} ltr noFill />
                    <Field label="الباسورد" value={pass} onChange={setPass} type="password" ltr noFill />
                    <div style={{ display: 'flex', gap: 8 }}>
                        <Btn onClick={() => { setTried(true); sync.signIn(mail.trim(), pass); }}>دخول</Btn>
                        <Btn variant="ghost" onClick={() => { setTried(true); sync.signUp(mail.trim(), pass); }}>أنشئ حساب جديد</Btn>
                    </div>
                    {tried && sync.error ? <div className="w-help">{sync.error}</div> : null}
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
