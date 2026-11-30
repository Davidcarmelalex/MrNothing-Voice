import { normalizeTypedPairCode } from '@twring/contracts';
import { describe, expect, it } from 'vitest';

import {
  CONNECTOR_CODE_EXAMPLE,
  PRIVATE_CODE_EXAMPLE,
  PRIVATE_CODE_MAX_LENGTH,
  codeCharacters,
  codeHint,
} from './code-copy';

describe('code copy', () => {
  it('the hint ends with the example it names', () => {
    expect(codeHint(PRIVATE_CODE_EXAMPLE)).toBe('For example 7KQ2-M9XD-4HTP-W3RV');
    expect(codeHint(CONNECTOR_CODE_EXAMPLE)).toBe('For example ABCD-EFGH');
  });

  it('the count matches the example length', () => {
    expect(codeCharacters(PRIVATE_CODE_EXAMPLE)).toBe(16);
    expect(codeCharacters(CONNECTOR_CODE_EXAMPLE)).toBe(8);
    expect(PRIVATE_CODE_MAX_LENGTH).toBe(PRIVATE_CODE_EXAMPLE.length);
  });

  it('the typed-code normaliser accepts the shown private example', () => {
    expect(normalizeTypedPairCode(PRIVATE_CODE_EXAMPLE)).toBe('7KQ2M9XD4HTPW3RV');
  });
});
