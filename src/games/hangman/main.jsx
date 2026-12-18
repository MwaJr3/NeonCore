import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import GamePage from './GamePage.jsx';
import '../../styles/main.scss';

createRoot(document.getElementById('root')).render(<StrictMode><GamePage /></StrictMode>);
