export type SecurityResult = {
  url: string;
  https: boolean;
  validDomain: boolean;
  punycode: boolean;
  shortened: boolean;
  verdict: 'NO OBVIOUS TECHNICAL WARNING' | 'CAUTION ADVISED' | 'INVALID URL';
  checks: { label: string; status: 'pass' | 'warn' | 'fail'; detail: string }[];
};

const shortenedHosts = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd']);

export function checkUrl(raw: string): SecurityResult {
  let parsed: URL;
  try { parsed = new URL(raw); } catch {
    return { url: raw, https: false, validDomain: false, punycode: false, shortened: false, verdict: 'INVALID URL', checks: [{ label: 'URL format', status: 'fail', detail: 'The value is not a valid absolute URL.' }] };
  }
  const hostname = parsed.hostname.toLowerCase();
  const https = parsed.protocol === 'https:';
  const validDomain = hostname.includes('.') && !hostname.includes('..');
  const punycode = hostname.startsWith('xn--') || hostname.includes('.xn--');
  const shortened = shortenedHosts.has(hostname);
  const checks: SecurityResult['checks'] = [
    { label: 'HTTPS', status: https ? 'pass' : 'warn', detail: https ? 'The connection uses HTTPS.' : 'The URL does not use HTTPS.' },
    { label: 'Domain format', status: validDomain ? 'pass' : 'warn', detail: validDomain ? 'The domain structure appears normal.' : 'The domain structure looks unusual.' },
    { label: 'Punycode', status: punycode ? 'warn' : 'pass', detail: punycode ? 'Internationalized/punycode domain detected; verify spelling carefully.' : 'No punycode pattern detected.' },
    { label: 'Shortened URL', status: shortened ? 'warn' : 'pass', detail: shortened ? 'The domain is a known URL-shortening service.' : 'No common URL-shortening host detected.' },
  ];
  const warnings = checks.filter(c => c.status === 'warn').length;
  return { url: raw, https, validDomain, punycode, shortened, verdict: warnings ? 'CAUTION ADVISED' : 'NO OBVIOUS TECHNICAL WARNING', checks };
}
