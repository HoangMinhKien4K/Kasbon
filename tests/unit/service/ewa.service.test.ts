import { describe, it, expect } from 'vitest';
import { computeAvailable, formatUsdc, toMinorUnits } from '@/server/service/ewa.service';

describe('computeAvailable', () => {
  it('returns 67% of earned minus pulled', () => {
    // 120 USDC earned = 120_000_000 minor
    // 67% of 120 = 80.4 USDC = 80_400_000 minor
    // pulled = 0
    const result = computeAvailable('120000000', '0');
    expect(result).toBe('80400000');
  });

  it('subtracts already pulled amount', () => {
    // 120 earned, 67% = 80400000, pulled 32000000
    // available = 80400000 - 32000000 = 48400000
    const result = computeAvailable('120000000', '32000000');
    expect(result).toBe('48400000');
  });

  it('returns 0 when all available is pulled', () => {
    const result = computeAvailable('120000000', '80400000');
    expect(result).toBe('0');
  });

  it('returns 0 when over-pulled (clamps to 0)', () => {
    const result = computeAvailable('10000000', '10000000');
    expect(result).toBe('0');
  });

  it('handles zero earned', () => {
    const result = computeAvailable('0', '0');
    expect(result).toBe('0');
  });

  it('safety reserve is 33% of earned', () => {
    // 100 USDC earned = 100_000_000
    // 67% available = 67_000_000
    // 33% reserved = 33_000_000
    const result = computeAvailable('100000000', '0');
    expect(result).toBe('67000000');
  });
});

describe('formatUsdc', () => {
  it('formats 8 USDC correctly', () => {
    expect(formatUsdc('8000000')).toBe('8.00 USDC');
  });

  it('formats 120 USDC correctly', () => {
    expect(formatUsdc('120000000')).toBe('120.00 USDC');
  });

  it('formats 80.40 USDC correctly', () => {
    expect(formatUsdc('80400000')).toBe('80.40 USDC');
  });

  it('formats 0 USDC correctly', () => {
    expect(formatUsdc('0')).toBe('0.00 USDC');
  });

  it('formats fractional USDC', () => {
    expect(formatUsdc('1500000')).toBe('1.50 USDC');
  });
});

describe('toMinorUnits', () => {
  it('converts 8.00 to 8000000', () => {
    expect(toMinorUnits('8.00')).toBe('8000000');
  });

  it('converts 120 to 120000000', () => {
    expect(toMinorUnits('120')).toBe('120000000');
  });

  it('converts 0.50 to 500000', () => {
    expect(toMinorUnits('0.50')).toBe('500000');
  });
});

describe('safety reserve', () => {
  it('33% of earned is always reserved', () => {
    const earned = '300000000'; // 300 USDC
    const available = computeAvailable(earned, '0');
    const reserved = BigInt(earned) - BigInt(available);
    // reserved should be 33% of 300 = 99 USDC = 99_000_000
    expect(reserved.toString()).toBe('99000000');
  });
});
