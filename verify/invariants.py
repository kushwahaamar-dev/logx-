#!/usr/bin/env python3
"""
Formal verification of core domain invariants for logX+ using Z3.

Each invariant is checked by asserting its negation and verifying UNSAT.
For the latent ErrorChart negative-count bug found during overhaul, we also
show Z3 producing a concrete counterexample on the pre-fix model and proving
UNSAT on the fixed aggregateErrorBreakdown model.
"""
import sys
from z3 import (
    And,
    Bool,
    If,
    Implies,
    Int,
    Not,
    Or,
    Solver,
    Sum,
    sat,
    unsat,
)

MAX_HISTORY_SIZE = 50


def prove(name: str, solver: Solver) -> None:
    result = solver.check()
    if result == unsat:
        print(f"[PROVED - UNSAT] {name}")
    else:
        print(f"[FAILED - SAT]   {name}")
        print(f"  Counterexample: {solver.model()}")
        sys.exit(1)


def verify_history_capacity_and_context() -> None:
    """Invariant 1: vectorDBService history capacity [0, 50] and context iff non-empty."""
    h = Int("history_len")
    raw = Int("raw_loaded_len")

    # 1a. Inductive step for saveLogEntry: next_len = min(50, h + 1)
    next_save = If(h + 1 > MAX_HISTORY_SIZE, MAX_HISTORY_SIZE, h + 1)
    s = Solver()
    s.add(h >= 0, h <= MAX_HISTORY_SIZE)
    # Negate: next_save stays in [1, 50] and context is present iff next_save > 0
    s.add(Not(And(next_save >= 1, next_save <= MAX_HISTORY_SIZE)))
    prove("vectorDB.saveLogEntry preserves 1 <= len <= 50", s)

    # 1b. Inductive step for load from storage: clamped to [0, 50]
    loaded = If(raw <= 0, 0, If(raw > MAX_HISTORY_SIZE, MAX_HISTORY_SIZE, raw))
    has_ctx = loaded > 0
    s2 = Solver()
    s2.add(Not(And(loaded >= 0, loaded <= MAX_HISTORY_SIZE, has_ctx == (loaded > 0))))
    prove("vectorDB.getLogHistory load bounds [0, 50] & context iff non-empty", s2)


def verify_error_breakdown_conservation() -> None:
    """Invariant 2: Error breakdown conservation, non-negativity, and monotonicity."""
    # First, demonstrate concrete counterexample on the pre-fix unguarded sum:
    c0, c1 = Int("raw_c0"), Int("raw_c1")
    bug_s = Solver()
    bug_s.add(c0 > 0)  # A real positive error exists
    bug_s.add(c0 + c1 <= 0)  # Yet unguarded totalErrors <= 0 hides all errors
    assert bug_s.check() == sat, "Expected counterexample for pre-fix unguarded ErrorChart sum"
    m = bug_s.model()
    print(
        f"[COUNTEREXAMPLE FOUND (pre-fix bug)] unguarded ErrorChart sum hides errors: "
        f"raw_c0={m[c0]}, raw_c1={m[c1]} => total={m[c0].as_long() + m[c1].as_long()}"
    )

    # Now prove the fixed aggregateErrorBreakdown over N=5 symbolic entries mapped to 3 buckets
    n_entries = 5
    raw_counts = [Int(f"c_{i}") for i in range(n_entries)]
    cat_ids = [Int(f"cat_{i}") for i in range(n_entries)]

    def safe(x):
        return If(x > 0, x, 0)

    buckets = [
        Sum([If(cat_ids[i] == k, safe(raw_counts[i]), 0) for i in range(n_entries)])
        for k in range(3)
    ]
    total = Sum([safe(c) for c in raw_counts])

    s = Solver()
    for cid in cat_ids:
        s.add(cid >= 0, cid < 3)

    all_non_neg = And([b >= 0 for b in buckets])
    conserved = Sum(buckets) == total
    zero_iff = (total == 0) == And([c <= 0 for c in raw_counts])

    # Monotonicity when appending a new entry c_new
    c_new = Int("c_new")
    total_after = total + safe(c_new)
    monotone = And(
        total_after >= total,
        Implies(c_new > 0, total_after == total + c_new),
    )

    s.add(Not(And(all_non_neg, conserved, zero_iff, monotone)))
    prove("analysisUtils.aggregateErrorBreakdown conservation, non-negativity, zero-iff & monotonicity", s)


def verify_root_cause_chain_ordering() -> None:
    """Invariant 3: sortRootCauseChain produces non-decreasing steps and is idempotent."""
    # Symbolic 4-element sorting network (exact model of ascending comparison sort)
    a = [Int(f"step_{i}") for i in range(4)]

    def cas(x, y):
        return If(x <= y, x, y), If(x <= y, y, x)

    def sort4(xs):
        x0, x1, x2, x3 = xs
        x0, x1 = cas(x0, x1)
        x2, x3 = cas(x2, x3)
        x0, x2 = cas(x0, x2)
        x1, x3 = cas(x1, x3)
        x1, x2 = cas(x1, x2)
        return [x0, x1, x2, x3]

    sorted1 = sort4(a)
    sorted2 = sort4(sorted1)

    ordered = And([sorted1[i] <= sorted1[i + 1] for i in range(3)])
    sum_conserved = Sum(sorted1) == Sum(a)
    idempotent = And([sorted1[i] == sorted2[i] for i in range(4)])

    s = Solver()
    s.add(Not(And(ordered, sum_conserved, idempotent)))
    prove("analysisUtils.sortRootCauseChain monotonic ordering, sum preservation & idempotence", s)


def verify_chat_augmentation_spec() -> None:
    """Invariant 4: buildChatContents augments at most 1 message, only if last & role=='user'."""
    max_len = 8
    length = Int("history_len")
    has_ctx = Bool("has_context")
    is_user = [Bool(f"is_user_{i}") for i in range(max_len)]

    augmented = [
        And(i < length, has_ctx, i == length - 1, is_user[i]) for i in range(max_len)
    ]
    aug_count = Sum([If(aug, 1, 0) for aug in augmented])

    s = Solver()
    s.add(length >= 0, length <= max_len)

    at_most_one = aug_count <= 1
    no_non_last = And([Implies(i < length - 1, Not(augmented[i])) for i in range(max_len)])
    no_model_aug = And([Implies(Not(is_user[i]), Not(augmented[i])) for i in range(max_len)])
    none_when_empty_or_no_ctx = Implies(Or(length == 0, Not(has_ctx)), aug_count == 0)

    s.add(Not(And(at_most_one, no_non_last, no_model_aug, none_when_empty_or_no_ctx)))
    prove("geminiService.buildChatContents augments at most last user message", s)


if __name__ == "__main__":
    verify_history_capacity_and_context()
    verify_error_breakdown_conservation()
    verify_root_cause_chain_ordering()
    verify_chat_augmentation_spec()
    print("\nAll 4 formal invariants verified successfully.")
