import { describe, expect, it } from 'vitest';
import { nextClassName, nextLevel } from './useAiTeachingOptions';

describe('planning ahead for next year', () => {
  it('moves each class up one level, and stops at the final year', () => {
    expect(nextLevel('Form 1')).toBe('Form 2');
    expect(nextLevel('Form 3')).toBe('Form 4');
    expect(nextLevel('Form 4')).toBeNull();
    expect(nextLevel('Grade 8')).toBe('Grade 9');
    expect(nextLevel('Grade 11')).toBe('Grade 12');
    expect(nextLevel('Grade 12')).toBeNull();
  });

  it('keeps the rest of the class name', () => {
    expect(nextClassName('Form 2A', 'Form 3')).toBe('Form 3A');
    expect(nextClassName('Form 2 Blue', 'Form 3')).toBe('Form 3 Blue');
    expect(nextClassName('Grade 10 Science', 'Grade 11')).toBe('Grade 11 Science');
    expect(nextClassName('grade 9b', 'Grade 10')).toBe('grade 10b');
  });
});
