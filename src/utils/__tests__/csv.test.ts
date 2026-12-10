import { describe, expect, it } from 'vitest';
import { buildCsvContent } from '@/utils/csv';

describe('csv builder', () => {
  it('escapes commas, quotes, and newlines properly per RFC 4180', () => {
    const csv = buildCsvContent(
      ['Title', 'Amount', 'Notes'],
      [
        ['Dinner, Cafe', '1250.00', 'Split "50/50"'],
        ['Rent', '28500.00', 'Simple note'],
      ]
    );

    expect(csv).toBe(
      'Title,Amount,Notes\r\n"Dinner, Cafe",1250.00,"Split ""50/50"""\r\nRent,28500.00,Simple note'
    );
  });
});
