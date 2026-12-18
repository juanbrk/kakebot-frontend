import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Sin globals de Vitest, RTL no desmonta solo entre tests.
afterEach(() => {
  cleanup();
});
