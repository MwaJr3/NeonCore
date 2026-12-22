import React from 'react';
import { createRoot } from 'react-dom/client';
import MemoryPage from './MemoryPage.jsx';
import '../../styles/main.scss';

createRoot(document.getElementById('root')).render(<React.StrictMode><MemoryPage /></React.StrictMode>);
