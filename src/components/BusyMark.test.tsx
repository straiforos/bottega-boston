import { cleanup, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it } from 'vitest';
import { BusyMark } from './BusyMark';

afterEach(cleanup);

describe('BusyMark', () => {
  it('announces the wait unless it is decorative', async () => {
    const { container, rerender } = render(<BusyMark label="Polishing photo…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Polishing photo…');
    expect((await axe(container)).violations).toEqual([]);
    rerender(<BusyMark label="Polishing photo…" decorative />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
