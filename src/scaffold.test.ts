import { expect, test } from 'vitest';
import { atom, createStore } from 'jotai';

test('practice state can be read and updated', () => {
  const store = createStore();
  const tempo = atom(1);
  store.set(tempo, 0.75);
  expect(store.get(tempo)).toBe(0.75);
});
