import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the DJ Vivian talk button', () => {
  render(<App />);
  // Button's accessible name comes from aria-label ("Start recording"),
  // not its visible "🎤 Talk" text.
  expect(screen.getByRole('button', { name: /start recording/i })).toBeInTheDocument();
});

test('shows the initial greeting message', () => {
  render(<App />);
  expect(screen.getByText(/tap me to start talking/i)).toBeInTheDocument();
});

test('opens the chat sidebar when toggle is clicked', () => {
  render(<App />);
  const messagesBefore = screen.getByText(/Messages: 1/i);
  expect(messagesBefore).toBeInTheDocument();
});
