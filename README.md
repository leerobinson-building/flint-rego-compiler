# `@signicat/flint-rego-compiler`

> Translate FLINT frames into deterministic OPA / Rego policy.

**Apache 2.0** licensed. The compiler used inside Meridian's
norm-engineering pipeline, extracted as a standalone open-source
primitive so the regulatory-engineering community can build on it
without depending on the rest of the Meridian platform.

---

## What is FLINT?

**FLINT** (Formal Language for the Interpretation of Normative Texts)
is a structured representation of legal norms developed at TU Delft.
It expresses a regulation as three intersecting collections:

- **Acts** — what who-may-do-what-to-what (the 5-tuple: actor, action,
  object, recipient, conditions)
- **Facts** — predicates the law references (e.g. *"is a high-risk AI
  system under Art. 6"*)
- **Duties** — obligations + their bearers, triggers, deadlines, and
  breach consequences

A complete legal article typically decomposes into one *Frame* of
acts, facts, and duties.

## What does this compiler do?

Given a validated `FlintFrame`, it produces a **deterministic Rego
policy** that an OPA evaluator can run. The output is meant to be
SME-reviewable: comments preserve the legal lineage, predicate names
mirror the FLINT facts, and the structure is identical for identical
inputs.

```ts
import {
  compileFrameToRego,
  validateFlintFrame,
  buildFrame,
  buildAct,
  buildFact,
  buildDuty,
} from '@signicat/flint-rego-compiler';

const frame = buildFrame({
  acts: [
    buildAct({
      id: 'act_eu_ai_act_art9_riskmgmt',
      actor: 'provider',
      action: 'establishes',
      object: 'risk_management_system',
      recipient: null,
      preconditions: { is_high_risk: true },
      postconditions: {},
    }),
  ],
  facts: [
    buildFact({
      id: 'is_high_risk_ai_system',
      description: 'AI system in Annex III category',
      predicate: 'is_high_risk_ai_system',
      source_article: 'EU AI Act Art.6',
    }),
  ],
  duties: [
    buildDuty({
      id: 'duty_riskmgmt_iterative',
      holder: 'provider',
      claimant: 'market_surveillance_authority',
      triggered_by: 'is_high_risk_ai_system',
      deadline: null,
      breach_consequence: 'penalty up to EUR 15M or 3% turnover',
    }),
  ],
});

const validation = validateFlintFrame(frame);
if (!validation.valid) throw new Error(validation.errors.join('; '));

const rego = compileFrameToRego(validation.frame, {
  package_name: 'eu_ai_act.art_9',
  obligation_id: 'EU-AI-ACT-ART-9',
});

console.log(rego);
```

## What this is NOT

- **Not a legal opinion generator.** This is a deterministic compiler;
  it produces *draft* Rego that a Subject Matter Expert (SME) must
  review and sign off on before it's deployed against real decisions.
- **Not an LLM.** No AI calls. The compiler is pure functions, fully
  testable.
- **Not a full OPA policy framework.** It produces one Rego module per
  frame. Combining many frames into a bundle, signing the bundle,
  pushing to OPA, recording decisions — those are Meridian's
  responsibilities and are *not* in scope for this package.

## Why open-source it

Three reasons:

1. **Verifiability.** Regulators, auditors, and customers can read the
   exact code that transforms legal text into machine-evaluable policy.
   No black box.
2. **Standardisation.** FLINT-to-Rego compilation has been an academic
   pattern for 20 years. We want it to become a production standard
   with a reference implementation. This is the reference.
3. **Ecosystem.** If you're building a different regulatory platform
   (or a different consumer of Meridian's bundles), this is the
   primitive you'd otherwise write yourself.

## Install

```bash
npm install @signicat/flint-rego-compiler
# or
pnpm add @signicat/flint-rego-compiler
```

Requires Node.js ≥ 20.

## API

### `validateFlintFrame(input: unknown): FlintValidationResult`

Validates an arbitrary input against the FLINT schema. Returns:

```ts
{
  valid: true,
  frame: FlintFrame,
}
// or
{
  valid: false,
  errors: string[],
}
```

### `compileFrameToRego(frame: FlintFrame, opts: CompileOptions): string`

Compiles a frame to a Rego policy module. Options:

```ts
interface CompileOptions {
  package_name: string;      // e.g. 'eu_ai_act.art_9'
  obligation_id: string;     // e.g. 'EU-AI-ACT-ART-9'
  include_metadata?: boolean; // include source-article comments (default: true)
}
```

The output is a fully-formed Rego module, deterministic across runs.

### Builder helpers

`buildFrame`, `buildAct`, `buildFact`, `buildDuty` — convenience
constructors with sensible defaults.

## Versioning

Semantic versioning. Breaking changes to the compiler output
constitute a major version bump — downstream callers may have OPA
bundles pinned to specific Rego shapes.

## Contributing

Contributions welcome. The compiler is intentionally small:

- Open an issue describing the legal pattern that's not yet representable
- Submit a PR with a test case (input frame + expected Rego output)
- The test suite uses [Vitest](https://vitest.dev/); `pnpm test`

## Citation

If you use this in academic work, please cite:

```
@software{signicat_flint_rego_2026,
  author       = {Signicat},
  title        = {FLINT-to-Rego Compiler},
  version      = {0.1.0},
  year         = {2026},
  publisher    = {Signicat},
  url          = {https://github.com/signicat/flint-rego-compiler},
}
```

For the underlying FLINT formalism, see:

> van Doesburg, R., van Engers, T. (2019). *FLINT — Formal Language
> for the Interpretation of Normative Texts.* TU Delft.

## License

Apache 2.0. See [LICENSE](./LICENSE).
