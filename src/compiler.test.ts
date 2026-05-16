import { describe, expect, it } from 'vitest';
import { compileFrameToRego } from './compiler.js';
import { buildAct, buildDuty, buildFact, buildFrame } from './flint.js';

describe('compileFrameToRego', () => {
  const FRAME = buildFrame({
    acts: [
      buildAct({
        id: 'a1',
        actor: 'controller',
        action: 'processes',
        object: 'personal_data',
        preconditions: { lawful_basis_present: true, consent: 'explicit' },
      }),
    ],
    facts: [
      buildFact({
        id: 'f1',
        description: 'subject is in the EU',
        predicate: 'is_eu_resident',
        source_article: 'GDPR-Art.3',
      }),
    ],
    duties: [
      buildDuty({
        id: 'd1',
        holder: 'controller',
        claimant: 'data_subject',
        triggered_by: 'a1',
        deadline: 'P30D',
        breach_consequence: 'fine 4% turnover',
      }),
    ],
  });

  const opts = { package_path: 'meridian.demo', obligation_id: 'GDPR-ART-6-OBL', framework_id: 'GDPR' };

  it('produces output with header, package, default rules, and act/fact bodies', () => {
    const rego = compileFrameToRego(FRAME, opts);
    expect(rego).toContain('package meridian.demo');
    expect(rego).toContain('import rego.v1');
    expect(rego).toContain('default allow := false');
    expect(rego).toContain('default deny := false');
    expect(rego).toContain('is_eu_resident(_x)');
    expect(rego).toContain('input.act == "processes"');
    expect(rego).toContain('input.context.lawful_basis_present == true');
    expect(rego).toContain('input.context.consent == "explicit"');
    expect(rego).toContain('# obligation_id: GDPR-ART-6-OBL');
    expect(rego).toContain('# framework_id:  GDPR');
  });

  it('is deterministic — same frame yields byte-identical output', () => {
    const a = compileFrameToRego(FRAME, opts);
    const b = compileFrameToRego(FRAME, opts);
    expect(a).toBe(b);
  });

  it('serialises duty descriptions as comments', () => {
    const rego = compileFrameToRego(FRAME, opts);
    expect(rego).toMatch(/# - d1: controller owes data_subject \(deadline=P30D\); breach: fine 4% turnover/);
  });
});
