import test from "node:test";
import assert from "node:assert/strict";
import { ash, book, ezra, followup, lead, nextTownClue, trail } from "../src/world/casebook.ts";

test("the campfire trail appears only after the wheel marks and clears on discovery", () => {
  assert.equal(nextTownClue([]).line, trail);
  assert.equal(nextTownClue([trail]).line, ash);
  assert.equal(nextTownClue([trail, ash]).line, ezra);
  assert.equal(nextTownClue([trail, ash, ezra]), undefined);
});

test("finding the ash first still unlocks the cart question without repeating the trail", () => {
  lead(ash);
  lead(ash);
  assert.deepEqual(book.getState().notes.leads, [ash]);
  assert.equal(followup(0)[0].label, "Recognise the cart?");
  assert.equal(nextTownClue([ezra, ash]).line, trail);
  assert.equal(nextTownClue([ezra, ash, trail]), undefined);
});
