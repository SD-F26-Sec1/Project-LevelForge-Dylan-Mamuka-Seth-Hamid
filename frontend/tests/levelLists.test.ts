// Unit tests for the editor's Load list, save ownership and sign-up rules. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { editableLevels, levelStatsLabel, ownedBySomeoneElse } from "../src/levelLists.ts";
import { signupProblem } from "../src/accountRules.ts";
import type { LevelDocument } from "../src/level.ts";

function level(slug: string, author: string | null, name = slug): LevelDocument {
  return { slug, name, data: "{}", author };
}

const LEVELS = [
  level("zeta", "dylan", "Zeta"),
  level("guest-draft", null, "Guest draft"),
  level("seths-level", "seth"),
  level("alpha", "dylan", "alpha"),
];

test("a logged in creator only sees their own levels, in name order", () => {
  assert.deepEqual(
    editableLevels(LEVELS, "dylan").map((l) => l.slug),
    ["alpha", "zeta"],
  );
});

test("a guest only sees levels saved without an account", () => {
  assert.deepEqual(
    editableLevels(LEVELS, null).map((l) => l.slug),
    ["guest-draft"],
  );
});

test("a level is someone else's only when another user owns it", () => {
  assert.equal(ownedBySomeoneElse(level("a", "seth"), "dylan"), true);
  assert.equal(ownedBySomeoneElse(level("a", "seth"), null), true);
  assert.equal(ownedBySomeoneElse(level("a", "dylan"), "dylan"), false);
  assert.equal(ownedBySomeoneElse(level("a", null), "dylan"), false);
  assert.equal(ownedBySomeoneElse(level("a", null), null), false);
});

test("sign-up accepts a normal username and password", () => {
  assert.equal(signupProblem("dylan_l-2", "hunter22"), null);
});

test("sign-up rejects short, long or unusual usernames", () => {
  assert.match(signupProblem("ab", "hunter22") ?? "", /Usernames/);
  assert.match(signupProblem("a".repeat(33), "hunter22") ?? "", /Usernames/);
  assert.match(signupProblem("dylan lanza", "hunter22") ?? "", /Usernames/);
  assert.match(signupProblem("<script>", "hunter22") ?? "", /Usernames/);
});

test("sign-up rejects passwords that are too short or too long", () => {
  assert.match(signupProblem("dylan", "12345") ?? "", /at least 6/);
  assert.match(signupProblem("dylan", "x".repeat(73)) ?? "", /too long/);
  assert.equal(signupProblem("dylan", "x".repeat(72)), null);
});

test("level stats show plays, clears and the best time", () => {
  assert.equal(levelStatsLabel({ plays: 12, clears: 3, bestTimeMs: 9658 }), "12 plays · 3 clears · Best 9.7s");
});

test("level stats use singular words and skip a missing best time", () => {
  assert.equal(levelStatsLabel({ plays: 1, clears: 1, bestTimeMs: null }), "1 play · 1 clear");
  assert.equal(levelStatsLabel({}), "0 plays · 0 clears");
});
