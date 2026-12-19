import { cleanup, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it } from 'vitest';
import { StickyActionBar } from './StickyActionBar';

afterEach(cleanup);

describe('StickyActionBar', () => {
  it('pins labelled actions and optional wait copy', async () => {
    render(
      <StickyActionBar label="Studio actions" status="Polishing photo…" busy>
        <button type="button">Generate</button>
      </StickyActionBar>,
    );
    const bar = screen.getByRole('region', { name: 'Studio actions' });
    expect(screen.getByRole('button', { name: 'Generate' })).toBeTruthy();
    expect(screen.getByText('Polishing photo…')).toBeTruthy();
    expect((await axe(bar)).violations).toEqual([]);
  });
});
