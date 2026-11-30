import { describe, expect, it } from 'vitest';
import { checkUrl, isPrivateOrInternalIp } from '../lib/security';

describe('Digital security URL check and SSRF guards', () => {
  it('passes valid public HTTPS URLs without claiming a full safety guarantee', () => {
    const res = checkUrl('https://www.irctc.co.in/nget/train-search');
    expect(res.https).toBe(true);
    expect(res.validDomain).toBe(true);
    expect(res.verdict).toBe('NO OBVIOUS TECHNICAL WARNING');
    expect(res.disclaimer).toContain('NOT a safety guarantee');
  });

  it('warns on HTTP, shortened URLs, punycode, and brand lookalikes', () => {
    expect(checkUrl('http://example.com').verdict).toBe('CAUTION ADVISED');
    expect(checkUrl('https://bit.ly/3abcxyz').shortened).toBe(true);
    expect(checkUrl('https://xn--bcher-kva.example').punycode).toBe(true);
    const phishing = checkUrl('https://irctc-refund-verify.xyz/login?redirect=http://evil.top');
    expect(phishing.suspiciousPatterns.length).toBeGreaterThanOrEqual(2);
    expect(phishing.verdict).toBe('HIGH RISK / UNSAFE TARGET');
  });

  it('blocks SSRF / private IP / non-HTTP targets', () => {
    expect(isPrivateOrInternalIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrInternalIp('169.254.169.254')).toBe(true);
    expect(isPrivateOrInternalIp('10.10.1.5')).toBe(true);
    expect(isPrivateOrInternalIp('8.8.8.8')).toBe(false);

    expect(checkUrl('http://localhost:3000/api/auth/me').internalTarget).toBe(true);
    expect(checkUrl('http://169.254.169.254/latest/meta-data').verdict).toBe('HIGH RISK / UNSAFE TARGET');
    expect(checkUrl('javascript:alert(1)').verdict).toBe('INVALID URL');
  });
});
