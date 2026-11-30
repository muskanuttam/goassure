import dns from 'node:dns/promises';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkUrl, isPrivateOrInternalIp } from '@/lib/security';
import { recordSecurityCheck } from '@/lib/store';

export const runtime = 'nodejs';

const schema = z.object({
  url: z.string().trim().min(1, 'Enter a URL to check.').max(2048, 'URL is too long.'),
});

async function checkSafeBrowsingIfConfigured(targetUrl: string): Promise<'SAFE_BROWSING_CLEAR' | 'SAFE_BROWSING_FLAGGED' | 'LOCAL_CHECKS_ONLY'> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim();
  if (!apiKey) return 'LOCAL_CHECKS_ONLY';
  try {
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'goassure', clientVersion: '1.0.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url: targetUrl }],
          },
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return 'LOCAL_CHECKS_ONLY';
    const data = (await res.json()) as { matches?: unknown[] };
    return Array.isArray(data.matches) && data.matches.length > 0 ? 'SAFE_BROWSING_FLAGGED' : 'SAFE_BROWSING_CLEAR';
  } catch {
    return 'LOCAL_CHECKS_ONLY';
  }
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = schema.parse(body);
    const result = checkUrl(parsed.url);

    // SSRF Guard: Never perform DNS or outbound reputation requests for invalid or internal targets.
    if (result.verdict !== 'INVALID URL' && !result.internalTarget) {
      try {
        const host = new URL(result.url).hostname;
        const resolved = await dns.lookup(host, { all: true });
        if (resolved.some((entry) => isPrivateOrInternalIp(entry.address))) {
          result.internalTarget = true;
          result.verdict = 'HIGH RISK / UNSAFE TARGET';
          result.suspiciousPatterns.push('Domain resolves to a private or loopback IP address (SSRF risk)');
          result.checks.push({
            label: 'Network boundary check',
            status: 'fail',
            detail: 'This domain resolves to a private/internal network address and was blocked from server inspection.',
          });
          return NextResponse.json(result);
        }
      } catch {
        // DNS resolution can fail when offline or for nonexistent domains; surface gracefully without exposing server details.
        result.checks.push({
          label: 'DNS lookup',
          status: 'warn',
          detail: 'Could not verify public DNS record right now (domain may be invalid or network offline).',
        });
        if (result.verdict === 'NO OBVIOUS TECHNICAL WARNING') {
          result.verdict = 'CAUTION ADVISED';
        }
      }

      const reputation = await checkSafeBrowsingIfConfigured(result.url);
      result.reputationStatus = reputation;
      if (reputation === 'SAFE_BROWSING_FLAGGED') {
        result.verdict = 'HIGH RISK / UNSAFE TARGET';
        result.checks.push({
          label: 'Google Safe Browsing',
          status: 'fail',
          detail: 'Flagged by Google Safe Browsing for potential phishing, malware, or unwanted software.',
        });
      } else if (reputation === 'SAFE_BROWSING_CLEAR') {
        result.checks.push({
          label: 'Google Safe Browsing',
          status: 'pass',
          detail: 'No match found in Google Safe Browsing at check time (not a guarantee).',
        });
      }
    }

    await recordSecurityCheck({
      url: result.url,
      https: result.https,
      validDomain: result.validDomain,
      punycode: result.punycode,
      shortened: result.shortened,
      verdict: result.verdict,
      details: {
        suspiciousPatterns: result.suspiciousPatterns,
        reputationStatus: result.reputationStatus,
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues[0]?.message : 'Invalid security check request.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
