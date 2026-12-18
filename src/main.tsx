import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './ui';
import { App } from './App';
import './base.css';
import './style.css';
import './safe.css';
import { purgeDemoData } from './purge';

/* شيل البيانات التجريبية قبل ما التطبيق يقرأ أي حاجة من التخزين */
purgeDemoData();

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);
