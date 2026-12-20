import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ---------- storage ---------- */
const memory: Record<string, string> = {};
function safeStorage(): Storage | null {
    try {
        const s = window.localStorage;
        s.getItem('probe');
        return s;
    } catch (error) {
        return null;
    }
}
export function useLocalState<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(() => {
        const s = safeStorage();
        const raw = s ? s.getItem(key) : memory[key];
        if (raw === null || raw === undefined) return initial;
        try {
            return JSON.parse(raw) as T;
        } catch (error) {
            return initial;
        }
    });
    const [ready] = useState(true);
    const message = safeStorage() ? '' : 'Not saved. Changes last only while this File is open.';
    useEffect(() => {
        const s = safeStorage();
        const raw = JSON.stringify(value);
        if (s) {
            try { s.setItem(key, raw); } catch (error) { /* ignore */ }
        } else {
            memory[key] = raw;
        }
    }, [key, value]);
    return [value, setValue, { ready, message }] as const;
}

/* ---------- router ---------- */
const RouterContext = createContext<{ path: string; go: (to: string) => void }>({ path: '/', go: () => {} });

function readHash() {
    const raw = window.location.hash.replace(/^#/, '');
    return raw === '' ? '/' : raw;
}

export function FileRouter({ children }: { children: React.ReactNode }) {
    const [path, setPath] = useState(readHash);
    useEffect(() => {
        const onHash = () => setPath(readHash());
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);
    const go = useCallback((to: string) => {
        window.location.hash = to;
        setPath(to);
        window.scrollTo({ top: 0 });
    }, []);
    return <RouterContext.Provider value={{ path, go }}>{children}</RouterContext.Provider>;
}

export function Link({ to, className, children, ...rest }: { to: string; className?: string; children?: React.ReactNode } & Record<string, any>) {
    const { go } = useContext(RouterContext);
    return <a href={`#${to}`} className={className} onClick={(event) => { event.preventDefault(); go(to); }} {...rest}>{children}</a>;
}

export function Routes({ children }: { children: React.ReactNode }) {
    const { path } = useContext(RouterContext);
    const items = React.Children.toArray(children) as React.ReactElement[];
    const match = items.find((item) => item.props.path === path) || items.find((item) => item.props.path === '/');
    return <>{match ? match.props.element : null}</>;
}

export function Route({ element }: { path: string; element: React.ReactNode }) {
    return <>{element}</>;
}

/* ---------- layout ---------- */
export function FileCard({ children, lang, dir }: { children: React.ReactNode; lang?: string; dir?: string }) {
    return <div className="file-card" lang={lang} dir={dir}>{children}</div>;
}

export function Group({ label, children, heading }: { label?: string; children?: React.ReactNode; heading?: boolean }) {
    return <section className="file-group">{label ? (heading ? <h2 className="file-group-title">{label}</h2> : <h3 className="file-group-label">{label}</h3>) : null}{children}</section>;
}

export function Paragraph({ children }: { children?: React.ReactNode }) {
    return <p className="file-paragraph">{children}</p>;
}

export function Caption({ children }: { children?: React.ReactNode }) {
    return <p className="file-caption">{children}</p>;
}

export function Closing({ children }: { children?: React.ReactNode }) {
    return <p className="file-closing">{children}</p>;
}

export function Callout({ title, tone, children }: { title?: string; tone?: string; children?: React.ReactNode }) {
    return <div className={`file-callout${tone === 'danger' ? ' is-danger' : ''}`}>{title ? <strong>{title}</strong> : null}<div>{children}</div></div>;
}

export function Facts({ items }: { items: { label: string; value: React.ReactNode }[] }) {
    return <dl className="file-facts">{items.map((item, index) => <div className="file-fact" key={index}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>;
}

export function Row({ children }: { children?: React.ReactNode }) { return <div className="file-row">{children}</div>; }
export function Rows({ children }: { children?: React.ReactNode }) { return <div className="file-rows">{children}</div>; }

export function FileButton({ children, variant, compact, selected, onClick, ...rest }: { children?: React.ReactNode; variant?: string; compact?: boolean; selected?: boolean; onClick?: () => void } & Record<string, any>) {
    return <button type="button" className={`file-button${compact ? ' is-compact' : ''}`} data-variant={variant || 'secondary'} aria-pressed={selected ? 'true' : undefined} onClick={onClick} {...rest}>{children}</button>;
}

export function CopyButton({ text, label, variant }: { text: string; label: string; variant?: string }) {
    const [done, setDone] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setDone(true);
            setTimeout(() => setDone(false), 1800);
        } catch (error) {
            setDone(false);
        }
    };
    return <button type="button" className="file-button is-compact" data-variant={variant || 'secondary'} onClick={copy}>{done ? 'اتنسخ ✓' : label}</button>;
}

export function TextField({ label, value, onChange, type }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
    const id = useMemo(() => `f-${Math.random().toString(36).slice(2, 8)}`, []);
    return <label className="file-field" htmlFor={id}><span className="file-field-label">{label}</span><input id={id} className="file-input" type={type || 'text'} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
