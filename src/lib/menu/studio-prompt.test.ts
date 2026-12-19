import { describe, expect, it } from 'vitest';
import { buildStudioPrompt, composeStudioPrompt, isCateringSection } from './studio-prompt';

describe('studio-prompt', () => {
  it('uses dining studio lines and identity lock', () => {
    const text = buildStudioPrompt({
      dishName: 'Lasagna',
      description: 'Beef ragu and béchamel.',
      sectionName: 'Pasta',
    });
    expect(text).toMatch(/Lasagna/);
    expect(text).toMatch(/Beef ragu/);
    expect(text).toMatch(/white ceramic coupe/i);
    expect(text).not.toMatch(/hotel pan/i);
  });

  it('uses catering tray rules for Catering sections', () => {
    expect(isCateringSection('Catering · Pasta')).toBe(true);
    const text = buildStudioPrompt({
      dishName: 'Penne tray',
      description: 'Serves 12.',
      sectionName: 'Catering · Pasta',
    });
    expect(text).toMatch(/hotel pan/i);
    expect(text).toMatch(/never a single dining plate/i);
  });

  it('adds coffee and cake constraints', () => {
    const coffee = buildStudioPrompt({ dishName: 'Cappuccino', description: '', sectionName: 'Coffee & Tea' });
    expect(coffee).toMatch(/no latte art/i);
    const cake = buildStudioPrompt({
      dishName: 'Tiramisu cake',
      description: 'Two sponge layers.',
      sectionName: 'Dolci',
    });
    expect(cake).toMatch(/triangular dining slice/i);
    expect(cake).toMatch(/Do not leave it bare/i);
  });

  it('appends steering', () => {
    expect(composeStudioPrompt('Keep the dish.', '  no wine glass ')).toBe(
      'Keep the dish. Staff steering: no wine glass',
    );
    expect(composeStudioPrompt('Keep the dish.', '  ')).toBe('Keep the dish.');
  });
});
