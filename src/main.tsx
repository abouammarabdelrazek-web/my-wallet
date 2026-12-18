import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './ui';
import { App } from './App';
import './base.css';
import './style.css';
import './safe.css';

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);
