import { describe, expect, it } from 'vitest';
import { api } from '@/store/api';
import { store } from '@/store/store';

describe('store', () => {
  it('monta el reducer de RTK Query', () => {
    expect(store.getState()).toHaveProperty(api.reducerPath);
  });
});
