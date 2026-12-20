import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './ui';
import { App } from './App';
import './base.css';
import './style.css';
import './safe.css';
import { purgeDemoData } from './purge';
import { recoverData, purgeAdjustments } from './recover';
import { ErrorBoundary } from './guard';

/* شيل البيانات التجريبية قبل ما التطبيق يقرأ أي حاجة من التخزين */
purgeDemoData();
/* استرجاع: يصلّح فهرس الشهور، ويرجّع أي حركة اتشالت بالتنظيف القديم */
recoverData();
/* آخر خطوة: شيل أي حركة «تسوية رصيد» ورصيد الحساب يتعدّل بنفس مقدارها */
purgeAdjustments();

createRoot(document.getElementById('root')!).render(<ErrorBoundary><FileRouter><App /></FileRouter></ErrorBoundary>);
