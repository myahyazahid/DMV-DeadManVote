import test from 'node:test';
import assert from 'node:assert/strict';
import { CUTSCENES, shotSeconds } from '../src/cutscene/scripts.ts';

test('opening follows the V9 timeline without giving away the registry puzzle', () => {
  const [title, ...shots] = CUTSCENES.opening.shots;
  assert.ok(title.gate);
  let end = 0;
  for (const {tour, line, ...shot} of shots) {
    assert.equal(tour.from, end);
    assert.doesNotMatch(line.text, /1871|eleven/i);
    assert.equal(shotSeconds(shot, line.text), tour.until - tour.from);
    end = tour.until;
  }
  assert.equal(end, 25);
});

test('both election outcomes return to Ezra after the count', () => {
  for (const scene of [CUTSCENES.endingMaize, CUTSCENES.endingFatwell]) {
    assert.deepEqual(scene.shots.slice(-2).map(s => s.tour.id), ['sunset', 'end']);
    assert.match(scene.shots.at(-1).line.text, /Ezra Pike/);
  }
  assert.match(CUTSCENES.prologue.shots.at(-1).line.text, /Old Ruby Mine/);
});
