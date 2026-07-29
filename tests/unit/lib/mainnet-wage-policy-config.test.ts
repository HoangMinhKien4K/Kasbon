import { describe, expect, it } from 'vitest';
import { MAINNET_PASSPHRASE, MAINNET_RPC_URL, WAGE_POLICY_CONTRACT } from '@/lib/mainnet-wage-policy';

describe('mainnet wage policy configuration', () => {
  it('uses a valid Stellar contract address', () => {
    expect(WAGE_POLICY_CONTRACT).toMatch(/^C[A-Z2-7]{55}$/);
  });

  it('uses an HTTPS RPC endpoint', () => {
    expect(new URL(MAINNET_RPC_URL).protocol).toBe('https:');
  });

  it('uses the public network passphrase', () => {
    expect(MAINNET_PASSPHRASE).toBe('Public Global Stellar Network ; September 2015');
  });
});
