import { describe, expect, it } from 'vitest';
import { letterheadFor } from './letterhead';

describe('which letterhead a document gets', () => {
  it('without a school logo it is always the Ministry of Education', () => {
    for (const choice of [undefined, 'school', 'ministry']) expect(letterheadFor(choice, false, 'school')).toBe('ministry');
  });
  it('with a logo: the document’s own choice, then the usual one, then the school’s', () => {
    expect(letterheadFor('ministry', true, 'school')).toBe('ministry');
    expect(letterheadFor(undefined, true, 'ministry')).toBe('ministry');
    expect(letterheadFor(undefined, true, null)).toBe('school');
    expect(letterheadFor('nonsense', true, null)).toBe('school');
  });
});
