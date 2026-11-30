import { expect, it } from 'vitest';

import { statusLineMinHeight } from './status-height';

it('reserves one line at normal size and two lines at large text', () => {
  expect(statusLineMinHeight(19, 1)).toBe(25);
  expect(statusLineMinHeight(19, 2)).toBe(Math.ceil(19 * 1.3 * 2 * 2));
  expect(statusLineMinHeight(13, 2)).toBeGreaterThan(statusLineMinHeight(13, 1) * 2);
});

it('never shrinks below one line for a small font scale', () => {
  expect(statusLineMinHeight(13, 0.8)).toBe(statusLineMinHeight(13, 1));
});
