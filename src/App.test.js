import { render, screen } from '@testing-library/react';
import App from './App';

test('menampilkan layar booting Circus Baby', () => {
  render(<App />);
  expect(screen.getByText(/CIRCUS_BABY_MATRIX/)).toBeInTheDocument();
});
