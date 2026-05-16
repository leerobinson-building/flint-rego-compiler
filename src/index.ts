// @signicat/flint-rego-compiler — public surface.
//
// Open-source: Apache 2.0. The compiler used inside Meridian's
// norm-engineering pipeline. Translates a FLINT frame (Acts, Facts,
// Duties) into a draft OPA / Rego policy with deterministic output.
//
// Usage:
//   import { compileFrameToRego, validateFlintFrame } from '@signicat/flint-rego-compiler';
//
//   const result = validateFlintFrame(input);
//   if (!result.valid) { /* show result.errors */ }
//
//   const rego = compileFrameToRego(result.frame, {
//     package_name: 'eu_ai_act.art_9',
//     obligation_id: 'EU-AI-ACT-ART-9',
//   });

export * from './types.js';
export {
  FlintFrameSchema,
  validateFlintFrame,
  buildFrame,
  buildAct,
  buildFact,
  buildDuty,
} from './flint.js';
export { compileFrameToRego, type CompileOptions } from './compiler.js';
