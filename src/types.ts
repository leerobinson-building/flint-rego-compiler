// FLINT (Formal Language for the Interpretation of Normative Texts) —
// minimal type definitions extracted for the open-source compiler.
//
// FLINT was developed at TU Delft as a way to represent legal norms
// as a 5-tuple (Actor, Act, Object, Recipient, Consequence) plus
// supporting Facts and Duties. This package implements the frame
// representation + a deterministic compiler to OPA / Rego.
//
// See:
//   • Original paper: "FLINT — Formal Language for the Interpretation
//     of Normative Texts" (van Doesburg et al.)
//   • OPA / Rego: https://www.openpolicyagent.org/

export interface FlintAct {
  id: string;
  /** Who performs the act ("controller", "deployer", "agent"). */
  actor: string;
  /** Verb — what the actor does ("processes", "evaluates", "discloses"). */
  action: string;
  /** Object — what the action is performed on
   *  ("personal_data", "high_risk_AI_system"). */
  object: string;
  /** Optional recipient ("data_subject"). */
  recipient: string | null;
  /** Conditions that must hold for the act to be lawful. */
  preconditions: Record<string, unknown>;
  /** Conditions that arise after the act. */
  postconditions: Record<string, unknown>;
}

export interface FlintFact {
  id: string;
  description: string;
  /** Predicate the fact maps to in Rego (e.g. `is_high_risk_ai_system`). */
  predicate: string;
  source_article: string;
}

export interface FlintDuty {
  id: string;
  /** Party that bears the duty. */
  holder: string;
  /** Party that has the corresponding right. */
  claimant: string;
  /** What triggers the duty. */
  triggered_by: string;
  /** Deadline (ISO duration or specific date) — null if continuous. */
  deadline: string | null;
  /** What happens if the duty is breached. */
  breach_consequence: string;
}

export interface FlintFrame {
  acts: FlintAct[];
  facts: FlintFact[];
  duties: FlintDuty[];
}
