// FLINT frame helpers.
//
// FLINT (Frame-based Language for the Internet of Norms) models legal text
// as Acts (deontic actions), Facts (predicates), and Duties (obligations
// of one party owed to another). It's the input shape our Rego compiler
// expects. Two responsibilities here:
//
//   1. Validate that an agent-produced FLINT frame is well-formed enough
//      to compile (cross-references intact, ids unique, required fields
//      present).
//   2. Provide a small builder API used by tests + the agent's
//      generate_flint_frames sub-tool to assemble frames programmatically.

import { z } from 'zod';
import type { FlintAct, FlintDuty, FlintFact, FlintFrame } from './types.js';

// ─── zod schemas ──────────────────────────────────────────────────

const FlintActSchema: z.ZodType<FlintAct> = z.object({
  id: z.string().min(1),
  actor: z.string().min(1),
  action: z.string().min(1),
  object: z.string().min(1),
  recipient: z.string().nullable(),
  preconditions: z.record(z.string(), z.unknown()),
  postconditions: z.record(z.string(), z.unknown()),
});

const FlintFactSchema: z.ZodType<FlintFact> = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  predicate: z
    .string()
    .min(1)
    .regex(
      /^[a-z_][a-z0-9_]*$/,
      'predicate must be snake_case (lowercase, digits, underscores) so it survives Rego compilation',
    ),
  source_article: z.string(),
});

const FlintDutySchema: z.ZodType<FlintDuty> = z.object({
  id: z.string().min(1),
  holder: z.string().min(1),
  claimant: z.string().min(1),
  triggered_by: z.string().min(1),
  deadline: z.string().nullable(),
  breach_consequence: z.string(),
});

export const FlintFrameSchema: z.ZodType<FlintFrame> = z.object({
  acts: z.array(FlintActSchema),
  facts: z.array(FlintFactSchema),
  duties: z.array(FlintDutySchema),
});

export interface FlintValidationResult {
  ok: boolean;
  /** Hard structural errors (parse failures, duplicate ids). */
  errors: string[];
  /** Warnings the SME should review but don't block compilation. */
  warnings: string[];
  /** A score in 0..1 of how complete the frame is. */
  completeness: number;
}

export function validateFlintFrame(frame: unknown): FlintValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const parsed = FlintFrameSchema.safeParse(frame);
  if (!parsed.success) {
    errors.push(...parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`));
    return { ok: false, errors, warnings, completeness: 0 };
  }
  const f = parsed.data;

  // Uniqueness checks. Duplicate ids would silently break Rego cross-refs.
  const seen = new Set<string>();
  for (const arr of [f.acts, f.facts, f.duties] as { id: string }[][]) {
    for (const item of arr) {
      if (seen.has(item.id)) errors.push(`duplicate id: ${item.id}`);
      seen.add(item.id);
    }
  }

  // Each duty's `triggered_by` should reference a known fact or act. We're
  // intentionally lenient here (warning, not error) because legal language
  // sometimes triggers on un-modeled events.
  const knownIds = new Set<string>([...f.acts.map(a => a.id), ...f.facts.map(fa => fa.id)]);
  for (const d of f.duties) {
    if (d.triggered_by && !knownIds.has(d.triggered_by)) {
      warnings.push(`duty ${d.id} references unknown trigger ${d.triggered_by}`);
    }
  }

  // Completeness heuristic. A "real" obligation usually has at least one
  // act and one duty. Facts are nice-to-have, predicates are nice-to-have.
  let completeness = 0;
  if (f.acts.length > 0) completeness += 0.4;
  if (f.duties.length > 0) completeness += 0.4;
  if (f.facts.length > 0) completeness += 0.1;
  if (f.acts.every(a => Object.keys(a.preconditions).length > 0)) completeness += 0.05;
  if (f.duties.every(d => d.deadline !== null || d.breach_consequence.length > 0)) completeness += 0.05;

  return { ok: errors.length === 0, errors, warnings, completeness: Math.min(1, completeness) };
}

// ─── Builder helpers ───────────────────────────────────────────────

export function buildFrame(parts: Partial<FlintFrame> = {}): FlintFrame {
  return {
    acts: parts.acts ?? [],
    facts: parts.facts ?? [],
    duties: parts.duties ?? [],
  };
}

export function buildAct(over: Partial<FlintAct> & Pick<FlintAct, 'id' | 'actor' | 'action' | 'object'>): FlintAct {
  return {
    recipient: null,
    preconditions: {},
    postconditions: {},
    ...over,
  };
}

export function buildFact(over: Pick<FlintFact, 'id' | 'description' | 'predicate'> & Partial<FlintFact>): FlintFact {
  return {
    source_article: '',
    ...over,
  };
}

export function buildDuty(
  over: Pick<FlintDuty, 'id' | 'holder' | 'claimant' | 'triggered_by'> & Partial<FlintDuty>,
): FlintDuty {
  return {
    deadline: null,
    breach_consequence: '',
    ...over,
  };
}
