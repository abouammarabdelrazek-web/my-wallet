import React from 'react';

/* شبكة أمان: لو أي شاشة رمت خطأ، بنعرض رسالة بسيطة بدل شاشة فاضية أو انهيار. */
export class ErrorBoundary extends React.Component<{ children?: React.ReactNode }, { failed: boolean }> {
    constructor(props: { children?: React.ReactNode }) {
        super(props);
        this.state = { failed: false };
    }
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() { /* ignore */ }
    render() {
        if (!this.state.failed) return this.props.children;
        return <div dir="rtl" lang="ar" style={{ padding: '40px 20px', textAlign: 'center', color: '#cfe0f5', fontFamily: 'system-ui, sans-serif' }}>
            <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>حصلت مشكلة مؤقتة</p>
            <p style={{ fontSize: 13, color: '#9fb6d4', marginBottom: 18 }}>بياناتك محفوظة. اقفل التطبيق وافتحه تاني.</p>
            <button type="button" onClick={() => { this.setState({ failed: false }); window.location.hash = '/'; }}
                style={{ padding: '12px 22px', borderRadius: 12, border: 0, background: '#22e07a', color: '#04210f', fontWeight: 800, fontFamily: 'inherit' }}>رجّعني للرئيسية</button>
        </div>;
    }
}
