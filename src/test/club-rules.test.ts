import { describe, expect, it } from 'vitest';
import { ADMIN_LIMIT_ERROR, availabilityRate, canPlay, monthlyOutstanding, promotionError } from '@/lib/club-rules';
describe('Club business rules', () => {
  it('requires both approval and registration payment to play', () => {
    expect(canPlay({ status: 'pending', registration_paid: true })).toBe(false);
    expect(canPlay({ status: 'rejected', registration_paid: true })).toBe(false);
    expect(canPlay({ status: 'approved', registration_paid: false })).toBe(false);
    expect(canPlay({ status: 'approved', registration_paid: true })).toBe(true);
  });
  it('blocks a fourth administrator with the required error', () => {
    expect(promotionError('approved', 3)).toBe(ADMIN_LIMIT_ERROR);
    expect(promotionError('approved', 2)).toBeNull();
  });
  it('excludes rejected members from promotion', () => {
    expect(promotionError('rejected', 1)).toBe('Rejected members cannot be made admin.');
  });
  it('accumulates unpaid monthly dues in SAR', () => {
    expect(monthlyOutstanding(1, 0)).toBe(5);
    expect(monthlyOutstanding(2, 0)).toBe(10);
    expect(monthlyOutstanding(3, 0)).toBe(15);
  });
  it('clears only the matching paid amount and supports partial payment', () => {
    expect(monthlyOutstanding(3, 7)).toBe(8);
    expect(monthlyOutstanding(3, 15)).toBe(0);
  });
  it('computes attendance and availability without dividing by zero', () => {
    expect(availabilityRate(9, 10)).toBe(90);
    expect(availabilityRate(0, 0)).toBe(0);
  });
});
