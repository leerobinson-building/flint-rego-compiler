import { describe, expect, it } from 'vitest';
import { buildAct, buildDuty, buildFact, buildFrame, validateFlintFrame } from './flint.js';

describe('validateFlintFrame', () => {
  it('returns ok for a complete frame with one act + duty', () => {
    const frame = buildFrame({
      acts: [
        buildAct({
          id: 'a1',
          actor: 'controller',
          action: 'processes',
          object: 'personal_data',
          preconditions: { lawful_basis_present: true },
        }),
      ],
      facts: [buildFact({ id: 'f1', description: 'data is personal', predicate: 'is_personal_data', source_article: 'Art.4' })],
      duties: [
        buildDuty({
          id: 'd1',
          holder: 'controller',
          claimant: 'data_subject',
          triggered_by: 'a1',
          breach_consequence: 'fine up to 4%',
        }),
      ],
    });
    const result = validateFlintFrame(frame);
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.completeness).toBeGreaterThan(0.8);
  });

  it('rejects predicates that are not snake_case', () => {
    const frame = buildFrame({
      facts: [buildFact({ id: 'f1', description: 'foo', predicate: 'BadPredicate' })],
    });
    const result = validateFlintFrame(frame);
    expect(result.ok).toBe(false);
    expect(result.errors.some(e => e.includes('predicate'))).toBe(true);
  });

  it('flags duplicate ids as hard errors', () => {
    const frame = buildFrame({
      acts: [
        buildAct({ id: 'shared', actor: 'a', action: 'b', object: 'c' }),
        buildAct({ id: 'shared', actor: 'a', action: 'b', object: 'c' }),
      ],
    });
    const result = validateFlintFrame(frame);
    expect(result.ok).toBe(false);
    expect(result.errors.some(e => e.includes('duplicate id'))).toBe(true);
  });

  it('warns (does not error) on duties referencing unknown triggers', () => {
    const frame = buildFrame({
      acts: [buildAct({ id: 'a1', actor: 'a', action: 'b', object: 'c' })],
      duties: [
        buildDuty({
          id: 'd1',
          holder: 'h',
          claimant: 'c',
          triggered_by: 'does_not_exist',
        }),
      ],
    });
    const result = validateFlintFrame(frame);
    expect(result.ok).toBe(true);
    expect(result.warnings.some(w => w.includes('unknown trigger'))).toBe(true);
  });

  it('rejects malformed input outright', () => {
    const result = validateFlintFrame({ this: 'is not a frame' });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
