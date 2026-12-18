import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('arcade root', () => {
  it('renders one main landmark, a working skip link, and a clear heading', () => {
    render(<App />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Skip to games' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('heading', { level: 1, name: /choose your game/i })).toBeInTheDocument();
  });
});
