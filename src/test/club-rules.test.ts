import { describe, expect, it } from 'vitest';
import { ADMIN_LIMIT_ERROR, availabilityRate, canPlay, promotionError } from '@/lib/club-rules';
describe('Club business rules', () => {
  it('requires only approval to play', () => {
    expect(canPlay({ status: 'pending' })).toBe(false);
    expect(canPlay({ status: 'rejected' })).toBe(false);
    expect(canPlay({ status: 'approved' })).toBe(true);
  });
  it('blocks a fourth administrator with the required error', () => {
    expect(promotionError('approved', 3)).toBe(ADMIN_LIMIT_ERROR);
    expect(promotionError('approved', 2)).toBeNull();
  });
  it('excludes rejected members from promotion', () => {
    expect(promotionError('rejected', 1)).toBe('Rejected members cannot be made admin.');
  });
  it('computes attendance and availability without dividing by zero', () => {
    expect(availabilityRate(9, 10)).toBe(90);
    expect(availabilityRate(0, 0)).toBe(0);
  });
});
