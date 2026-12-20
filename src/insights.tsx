import React, { useMemo } from 'react';
import { Tx, formatMoney, monthLabel, shiftMonth, todayISO } from './store';
import { Card, SectionHead, catName, money } from './lib';

type W = any;

const outOf = (list: Tx[]) => list.filter((tx) => tx.t === 'out');
const sum = (list: Tx[]) => list.reduce((total, tx) => total + (Number(tx.amt) || 0), 0);
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function catTotals(list: Tx[]) {
    const map: Record<string, number> = {};
    outOf(list).forEach((tx) => {
        const key = catName(tx) || 'تانية';
        map[key] = (map[key] || 0) + (Number(tx.amt) || 0);
    });
    return map;
}

function median(values: number[]) {
    if (!values.length) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function analyse(allTx: Tx[], month: string) {
    const of = (key: string) => allTx.filter((tx) => tx.d.slice(0, 7) === key);
    const current = of(month);
    const prevKey = shiftMonth(month, -1);
    const prev = of(prevKey);
    const older = [shiftMonth(month, -2), shiftMonth(month, -3)].map(of);
    const expense = sum(outOf(current));
    const prevExpense = sum(outOf(prev));
    const olderTotals = older.map((list) => sum(outOf(list))).filter((value) => value > 0);
    const usual = olderTotals.length ? olderTotals.reduce((a, b) => a + b, 0) / olderTotals.length : 0;

    /* الأيام */
    const byDay: Record<string, number> = {};
    outOf(current).forEach((tx) => { byDay[tx.d] = (byDay[tx.d] || 0) + (Number(tx.amt) || 0); });
    const days = Object.keys(byDay).map((key) => ({ day: key, value: byDay[key] })).sort((a, b) => b.value - a.value);

    /* الأسابيع: ١-٧، ٨-١٤… */
    const byWeek: Record<number, number> = {};
    outOf(current).forEach((tx) => {
        const day = Number(tx.d.slice(8, 10)) || 1;
        const bucket = Math.min(4, Math.floor((day - 1) / 7));
        byWeek[bucket] = (byWeek[bucket] || 0) + (Number(tx.amt) || 0);
    });
    const weeks = Object.keys(byWeek).map((key) => ({
        bucket: Number(key),
        label: `${Number(key) * 7 + 1}-${Math.min(Number(key) * 7 + 7, 31)}`,
        value: byWeek[Number(key)],
    })).sort((a, b) => b.value - a.value);

    const isThisMonth = month === todayISO().slice(0, 7);
    const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
    const elapsed = isThisMonth ? Math.max(1, Number(todayISO().slice(8, 10))) : daysInMonth;

    /* الفئات */
    const cats = catTotals(current);
    const ranked = Object.keys(cats).map((key) => ({ key, value: cats[key] })).sort((a, b) => b.value - a.value);
    const prevCats = catTotals(prev);

    /* اللي بيتكرر: فئة بتظهر في الشهور اللي فاتت */
    const olderCats = older.map(catTotals);
    const recurring = ranked.map((row) => {
        const seen = olderCats.filter((map) => (map[row.key] || 0) > 0).length;
        const avg = olderCats.length ? olderCats.reduce((total, map) => total + (map[row.key] || 0), 0) / Math.max(1, olderCats.length) : 0;
        return { key: row.key, value: row.value, seen, avg };
    }).filter((row) => row.seen >= 2 && row.avg > 0).slice(0, 3);

    /* مبالغ اتكررت بنفس القيمة في الشهر */
    const sameAmount: Record<string, { key: string; amount: number; count: number }> = {};
    outOf(current).forEach((tx) => {
        const key = catName(tx) || 'تانية';
        const amount = Math.round((Number(tx.amt) || 0) * 100) / 100;
        const id = `${key}|${amount}`;
        if (!sameAmount[id]) sameAmount[id] = { key, amount, count: 0 };
        sameAmount[id].count += 1;
    });
    const repeats = Object.keys(sameAmount).map((id) => sameAmount[id]).filter((row) => row.count >= 3)
        .sort((a, b) => b.count * b.amount - a.count * a.amount).slice(0, 3);

    /* بره العادي: حركة أكبر بكتير من المعتاد في فئتها */
    const historyCats: Record<string, number[]> = {};
    [...outOf(prev), ...outOf(older[0] || []), ...outOf(older[1] || [])].forEach((tx) => {
        const key = catName(tx) || 'تانية';
        if (!historyCats[key]) historyCats[key] = [];
        historyCats[key].push(Number(tx.amt) || 0);
    });
    /* بره العادي: لازم البند يكون ليه تاريخ حقيقي، وإلا مفيش مقارنة أصلًا */
    const unusual = outOf(current).map((tx) => {
        const key = catName(tx) || 'تانية';
        const amount = Number(tx.amt) || 0;
        const samples = historyCats[key] || [];
        const base = samples.length >= 4 ? median(samples) : 0;
        return { tx, key, amount, base, ratio: base > 0 ? amount / base : 0 };
    }).filter((row) => row.base > 0 && row.ratio >= 2.5 && row.amount >= 100 && row.key !== 'تحويلات')
        .sort((a, b) => b.amount - a.amount).slice(0, 3);

    const daily = expense / elapsed;

    /* نصائح على مقاس الشهر: من نفس أرقامه، مش كلام عام */
    const tips: string[] = [];
    const fixed = ['تحويلات', 'أقساط', 'قروض', 'إيجار', 'ضرائب'];
    const trimable = ranked.filter((row) => fixed.indexOf(row.key) < 0);
    trimable.slice(0, 1).forEach((row) => {
        const save = Math.round(row.value * 0.2);
        tips.push(`لو قللت «${row.key}» 20% الشهر الجاي، هتوفر حوالي ${money(save)} ج.م — يعني ${money(Math.round(row.value - save))} ج.م بدل ${money(row.value)} ج.م.`);
    });
    const jumps = trimable.map((row) => {
        const avg = olderCats.length ? olderCats.reduce((total, map) => total + (map[row.key] || 0), 0) / olderCats.length : 0;
        return { key: row.key, value: row.value, avg, diff: avg > 0 ? row.value - avg : 0 };
    }).filter((row) => row.avg > 0 && row.diff > 0 && row.value > row.avg * 1.25).sort((a, b) => b.diff - a.diff);
    if (jumps[0]) tips.push(`«${jumps[0].key}» طلعت ${money(Math.round(jumps[0].diff))} ج.م فوق معدلك (${money(Math.round(jumps[0].avg))} ج.م) — ده أكبر حاجة اتغيرت الشهر ده.`);
    if (repeats[0]) {
        const row = repeats[0];
        const cut3 = Math.round(row.amount * Math.min(3, row.count - 1));
        tips.push(`«${row.key}» بنفس المبلغ ${formatMoney(row.amount)} ج.م اتكررت ${row.count} مرات — لو استغنت عن ${Math.min(3, row.count - 1)} منها توفر ${money(cut3)} ج.م.`);
    }
    const calmer = trimable.map((row) => {
        const avg = olderCats.length ? olderCats.reduce((total, map) => total + (map[row.key] || 0), 0) / olderCats.length : 0;
        return { key: row.key, value: row.value, avg };
    }).filter((row) => row.avg > 0 && row.value <= row.avg * 0.8).sort((a, b) => (a.value - a.avg) - (b.value - b.avg))[0];
    if (calmer) tips.push(`«${calmer.key}» نزل ${money(Math.round(calmer.avg - calmer.value))} ج.م عن معدلك — تمام كده، مفيش داعي تغيّر حاجة فيه.`);
    if (expense > 0) {
        const cap = Math.round((daily * 0.85) / 5) * 5;
        tips.push(`خطوة عملية: حدد لنفسك سقف ${money(cap)} ج.م في اليوم بدل ${money(Math.round(daily))} ج.م — لو مشيت عليه الشهر الجاي توفر حوالي ${money(Math.round((daily - cap) * elapsed))} ج.م.`);
    }

    return {
        expense, prevExpense, usual, ranked, prevCats, days, weeks, elapsed,
        daily, recurring, repeats, unusual, count: outOf(current).length,
        prevKey, tips: tips.slice(0, 5),
    };
}

export function Insights({ wallet, month }: { wallet: W; month: string }) {
    const data = useMemo(() => analyse(wallet.allTx as Tx[], month), [wallet.allTx, month]);
    const { expense, prevExpense, usual, ranked, days, weeks, daily, recurring, repeats, unusual, elapsed, prevKey, tips } = data;
    const label = monthLabel(month);

    if (!expense) {
        return <Card>
            <SectionHead title="تحليل مصاريفك" />
            <div className="w-help" style={{ marginTop: 8 }}>لسه مفيش مصاريف في {label} — أول ما تسجل حركة، التحليل يظهر هنا لوحده.</div>
        </Card>;
    }

    const verdict: string[] = [];
    verdict.push(`صرفت ${money(expense)} ج.م في ${label} على ${data.count} حركة.`);
    if (prevExpense > 0) {
        const diff = Math.round(expense - prevExpense);
        const share = Math.abs(pct(diff, prevExpense));
        verdict.push(diff >= 0
            ? `ده أكتر من ${monthLabel(prevKey)} بحوالي ${share}% (${money(Math.abs(diff))} ج.م زياده).`
            : `ده أقل من ${monthLabel(prevKey)} بحوالي ${share}% (وفّرت ${money(Math.abs(diff))} ج.م).`);
    } else {
        verdict.push(`مفيش شهر قبل كده بمصاريف نقارن بيه، فده أول شهر محسوب.`);
    }
    if (usual > 0) {
        const diff = Math.round(expense - usual);
        verdict.push(diff >= 0
            ? `معدلك الشهري حوالي ${money(usual)} ج.م، يعني الشهر ده أعلى من عادتك بحوالي ${money(Math.abs(diff))} ج.م.`
            : `معدلك الشهري حوالي ${money(usual)} ج.م، يعني الشهر ده أقل من عادتك بحوالي ${money(Math.abs(diff))} ج.م.`);
    }
    const topCat = ranked[0];
    if (topCat) verdict.push(`أكبر بند: ${topCat.key} بـ ${money(topCat.value)} ج.م — ${pct(topCat.value, expense)}% من مصاريفك.`);
    const cut = ranked.filter((row) => ['تحويلات', 'أقساط', 'قروض', 'إيجار', 'ضرائب'].indexOf(row.key) < 0)[0] || ranked[0];
    if (cut) verdict.push(`لو قللت ${cut.key} بـ 20% الشهر الجاي، هتوفر حوالي ${money(Math.round(cut.value * 0.2))} ج.م.`);

    return <>
        <Card>
            <SectionHead title="تحليل مصاريفك" action={<span className="w-more-link">{label}</span>} />
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {verdict.map((line, index) => <div key={index} style={{ fontSize: 12.5, lineHeight: 1.7, color: index === 0 ? '#fff' : 'var(--ink-2)', fontWeight: index === 0 ? 700 : 500 }}>{line}</div>)}
            </div>
        </Card>

        <Card>
            <SectionHead title="فين الفلوس بتروح" />
            <div style={{ marginTop: 6 }}>
                {ranked.slice(0, 5).map((row) => <div className="w-list-line" key={row.key}>
                    <span className="t">{row.key}</span>
                    <span className="s">{pct(row.value, expense)}%</span>
                    <span style={{ fontWeight: 800, fontSize: 12.5 }}>{formatMoney(row.value)}</span>
                </div>)}
            </div>
        </Card>

        <Card>
            <SectionHead title="الشهر ده ضد اللي فات" />
            <div style={{ marginTop: 6 }}>
                <div className="w-list-line"><span className="t">{label}</span><span className="s">الشهر ده</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{formatMoney(expense)}</span></div>
                <div className="w-list-line"><span className="t">{monthLabel(prevKey)}</span><span className="s">الشهر اللي فات</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{prevExpense ? formatMoney(prevExpense) : '—'}</span></div>
                {usual > 0 ? <div className="w-list-line"><span className="t">المعتاد</span><span className="s">متوسط شهورك</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{formatMoney(Math.round(usual))}</span></div> : null}
                <div className="w-list-line"><span className="t">متوسط اليوم</span><span className="s">على {elapsed} يوم</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{formatMoney(Math.round(daily))}</span></div>
                {days[0] ? <div className="w-list-line"><span className="t">أكبر يوم</span><span className="s">{days[0].day.slice(8, 10)} {label}</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{formatMoney(days[0].value)}</span></div> : null}
                {weeks[0] ? <div className="w-list-line"><span className="t">أكبر أسبوع</span><span className="s">من {weeks[0].label}</span><span style={{ fontWeight: 800, fontSize: 12.5 }}>{formatMoney(weeks[0].value)}</span></div> : null}
            </div>
        </Card>

        {tips.length > 0 ? <Card>
            <SectionHead title="نصايح على مقاسك" />
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {tips.map((line, index) => <div key={index} style={{ display: 'flex', gap: 8, fontSize: 12, lineHeight: 1.7, color: 'var(--ink-2)' }}>
                    <span style={{ color: '#22e07a', fontWeight: 800 }}>{index + 1}.</span>
                    <span>{line}</span>
                </div>)}
            </div>
        </Card> : null}

        {(recurring.length > 0 || repeats.length > 0 || unusual.length > 0) ? <Card>
            <SectionHead title="حاجات بتتكرر وبره العادي" />
            <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recurring.map((row) => <div key={'r-' + row.key} style={{ fontSize: 12, lineHeight: 1.65, color: 'var(--ink-2)' }}>
                    <b style={{ color: '#fff' }}>{row.key}</b> بترجع كل شهر تقريبًا — متوسطها {money(Math.round(row.avg))} ج.م، والشهر ده {money(row.value)} ج.م.
                </div>)}
                {repeats.map((row) => <div key={'s-' + row.key + row.amount} style={{ fontSize: 12, lineHeight: 1.65, color: 'var(--ink-2)' }}>
                    <b style={{ color: '#fff' }}>{row.key} {formatMoney(row.amount)}</b> اتكررت {row.count} مرات في الشهر — إجمالي {money(row.amount * row.count)} ج.م.
                </div>)}
                {unusual.map((row) => <div key={'u-' + row.tx.id} style={{ fontSize: 12, lineHeight: 1.65, color: '#ffb8c4' }}>
                    حركة كبيرة: <b style={{ color: '#fff' }}>{row.key} {formatMoney(row.amount)}</b> يوم {row.tx.d.slice(8, 10)} — معتادك في البند ده حوالي {money(Math.round(row.base))} ج.م.
                </div>)}
            </div>
        </Card> : null}
    </>;
}
