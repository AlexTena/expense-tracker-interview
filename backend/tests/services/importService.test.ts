vi.mock('../../src/db/knex.js', () => ({ default: {} }));
vi.mock('../../src/logger.js', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import {
  parseDate,
  parseAmount,
  detectDelimiter,
  parseCsvLine,
  suggestMapping,
  validateRow,
} from '../../src/services/importService';

describe('parseDate', () => {
  it('parses YYYY-MM-DD', () => {
    expect(parseDate('2024-03-15')).toBe('2024-03-15');
  });

  it('parses MM/DD/YYYY', () => {
    expect(parseDate('03/15/2024')).toBe('2024-03-15');
  });

  it('parses DD-MM-YYYY', () => {
    expect(parseDate('15-03-2024')).toBe('2024-03-15');
  });

  it('returns null for invalid date', () => {
    expect(parseDate('not-a-date')).toBeNull();
  });

  it('handles whitespace around date', () => {
    expect(parseDate('  2024-03-15  ')).toBe('2024-03-15');
  });

  it('parses YYYY/MM/DD', () => {
    expect(parseDate('2024/03/15')).toBe('2024-03-15');
  });
});

describe('parseAmount', () => {
  it('parses plain number', () => {
    expect(parseAmount('42.50')).toBe(42.5);
  });

  it('strips currency symbols', () => {
    expect(parseAmount('$42.50')).toBe(42.5);
    expect(parseAmount('€100')).toBe(100);
  });

  it('handles negative in parentheses', () => {
    expect(parseAmount('(50.00)')).toBe(-50);
  });

  it('returns null for non-numeric', () => {
    expect(parseAmount('abc')).toBeNull();
  });

  it('handles commas in numbers', () => {
    expect(parseAmount('1,234.56')).toBe(1234.56);
  });

  it('returns null for empty string', () => {
    expect(parseAmount('')).toBeNull();
  });
});

describe('detectDelimiter', () => {
  it('detects comma', () => {
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',');
  });

  it('detects semicolon', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
  });

  it('detects tab', () => {
    expect(detectDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t');
  });
});

describe('parseCsvLine', () => {
  it('splits simple comma-separated values', () => {
    expect(parseCsvLine('a,b,c', ',')).toEqual(['a', 'b', 'c']);
  });

  it('handles quoted fields with commas', () => {
    expect(parseCsvLine('"hello, world",b,c', ',')).toEqual(['hello, world', 'b', 'c']);
  });

  it('handles escaped quotes', () => {
    expect(parseCsvLine('"say ""hi""",b', ',')).toEqual(['say "hi"', 'b']);
  });

  it('handles empty fields', () => {
    expect(parseCsvLine('a,,c', ',')).toEqual(['a', '', 'c']);
  });
});

describe('suggestMapping', () => {
  it('maps standard header names', () => {
    const result = suggestMapping(['date', 'amount', 'description', 'category']);
    expect(result).toEqual({
      date: 'date',
      amount: 'amount',
      description: 'description',
      category: 'category',
    });
  });

  it('maps alternative header names', () => {
    const result = suggestMapping(['when', 'cost', 'notes', 'type']);
    expect(result).toEqual({
      date: 'when',
      amount: 'cost',
      description: 'notes',
      category: 'type',
    });
  });
});

describe('validateRow', () => {
  const validRow = {
    rowIndex: 0,
    originalData: {},
    date: '2024-03-15',
    amount: 42.5,
    description: 'Groceries',
    category: 'Food',
    categoryId: 1,
    skipped: false,
  };

  it('returns no errors for valid row', () => {
    expect(validateRow(validRow)).toEqual([]);
  });

  it('returns error for missing date', () => {
    const errors = validateRow({ ...validRow, date: null });
    expect(errors).toContainEqual(expect.objectContaining({ field: 'date' }));
  });

  it('returns error for amount <= 0', () => {
    const errors = validateRow({ ...validRow, amount: 0 });
    expect(errors).toContainEqual(expect.objectContaining({ field: 'amount' }));
  });

  it('returns error for empty description', () => {
    const errors = validateRow({ ...validRow, description: '' });
    expect(errors).toContainEqual(expect.objectContaining({ field: 'description' }));
  });
});
