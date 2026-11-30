export type SecurityCheckItem = {
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
};

export type SecurityResult = {
  url: string;
  https: boolean;
  validDomain: boolean;
  punycode: boolean;
  shortened: boolean;
  internalTarget: boolean;
  suspiciousPatterns: string[];
  reputationStatus: 'SAFE_BROWSING_CLEAR' | 'SAFE_BROWSING_FLAGGED' | 'LOCAL_CHECKS_ONLY';
  verdict: 'NO OBVIOUS TECHNICAL WARNING' | 'CAUTION ADVISED' | 'HIGH RISK / UNSAFE TARGET' | 'INVALID URL';
  checks: SecurityCheckItem[];
  disclaimer: string;
};

const SHORTENED_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'rebrand.ly',
  'buff.ly',
  'tiny.cc',
  'bit.do',
  's.id',
  'v.gd',
]);

const RISKY_TLDS = new Set(['xyz', 'top', 'click', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'zip', 'mov']);

const BRAND_KEYWORDS = [
  'irctc',
  'makemytrip',
  'goibibo',
  'redbus',
  'oyo',
  'booking',
  'airbnb',
  'uber',
  'olacabs',
  'paytm',
  'razorpay',
  'indianrail',
];

const OFFICIAL_DOMAIN_ALLOWLIST = new Set([
  'irctc.co.in',
  'www.irctc.co.in',
  'makemytrip.com',
  'www.makemytrip.com',
  'goibibo.com',
  'www.goibibo.com',
  'redbus.in',
  'www.redbus.in',
  'oyorooms.com',
  'www.oyorooms.com',
  'booking.com',
  'www.booking.com',
  'airbnb.com',
  'www.airbnb.com',
  'airbnb.co.in',
  'www.airbnb.co.in',
  'uber.com',
  'www.uber.com',
  'olacabs.com',
  'www.olacabs.com',
]);

export function isPrivateOrInternalIp(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (clean === '::1' || clean === '::' || clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) {
    return true;
  }
  const ipv4Match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;
  const [, a, b, c, d] = ipv4Match.map(Number);
  if ([a, b, c, d].some((n) => n > 255)) return true;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

export function isInternalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
    return isPrivateOrInternalIp(host);
  }
  return false;
}

const DISCLAIMER =
  'Basic technical link checks cannot detect every phishing page, compromised site, or malware payload. A passing check is NOT a safety guarantee.';

export function checkUrl(raw: string): SecurityResult {
  const trimmed = raw.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      url: raw,
      https: false,
      validDomain: false,
      punycode: false,
      shortened: false,
      internalTarget: false,
      suspiciousPatterns: ['Malformed URL'],
      reputationStatus: 'LOCAL_CHECKS_ONLY',
      verdict: 'INVALID URL',
      checks: [
        {
          label: 'URL format',
          status: 'fail',
          detail: 'The value is not a valid absolute URL (expected https://example.com/...).',
        },
      ],
      disclaimer: DISCLAIMER,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      url: parsed.toString(),
      https: false,
      validDomain: false,
      punycode: false,
      shortened: false,
      internalTarget: false,
      suspiciousPatterns: [`Unsupported protocol (${parsed.protocol})`],
      reputationStatus: 'LOCAL_CHECKS_ONLY',
      verdict: 'INVALID URL',
      checks: [
        {
          label: 'URL protocol',
          status: 'fail',
          detail: `Protocol "${parsed.protocol}" is not a standard web link. Only http:// and https:// URLs are supported.`,
        },
      ],
      disclaimer: DISCLAIMER,
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const https = parsed.protocol === 'https:';
  const internalTarget = isInternalHostname(hostname);
  const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':');
  const labels = hostname.split('.').filter(Boolean);
  const tld = labels[labels.length - 1] || '';
  const validDomain =
    !internalTarget &&
    !isIpAddress &&
    hostname.includes('.') &&
    !hostname.includes('..') &&
    labels.every((label) => /^[a-z0-9-]+$/i.test(label) && !label.startsWith('-') && !label.endsWith('-')) &&
    tld.length >= 2;
  const punycode = hostname.startsWith('xn--') || hostname.includes('.xn--');
  const shortened = SHORTENED_HOSTS.has(hostname);

  const suspiciousPatterns: string[] = [];
  if (parsed.username || parsed.password) {
    suspiciousPatterns.push('Embedded credentials (user:pass@host) in URL — common phishing technique');
  }
  if (isIpAddress) {
    suspiciousPatterns.push('Direct IP address used instead of an official domain name');
  }
  if (labels.length >= 5 && !OFFICIAL_DOMAIN_ALLOWLIST.has(hostname)) {
    suspiciousPatterns.push(`Deep subdomain chain (${labels.length} domain labels)`);
  }
  if (RISKY_TLDS.has(tld)) {
    suspiciousPatterns.push(`Uncommon or frequently abused top-level domain (.${tld})`);
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    suspiciousPatterns.push(`Non-standard port (:${parsed.port})`);
  }

  const brandHit = BRAND_KEYWORDS.find((kw) => hostname.includes(kw));
  if (brandHit && !OFFICIAL_DOMAIN_ALLOWLIST.has(hostname)) {
    suspiciousPatterns.push(`Contains brand keyword "${brandHit}" on an unrecognized domain (${hostname})`);
  }

  const queryKeys = Array.from(parsed.searchParams.keys()).map((k) => k.toLowerCase());
  if (queryKeys.some((k) => ['redirect', 'redirect_uri', 'next', 'url', 'target', 'dest'].includes(k))) {
    suspiciousPatterns.push('Contains redirect parameter in query string — verify final destination');
  }

  const checks: SecurityCheckItem[] = [
    {
      label: 'HTTPS encryption',
      status: https ? 'pass' : 'warn',
      detail: https
        ? 'The link uses HTTPS encryption in transit.'
        : 'The link uses plain HTTP (unencrypted). Never enter passwords or payment details on HTTP.',
    },
    {
      label: 'Domain format',
      status: internalTarget ? 'fail' : validDomain ? 'pass' : 'warn',
      detail: internalTarget
        ? 'Points to a localhost or private/internal network address — blocked for safety.'
        : validDomain
          ? `Domain "${hostname}" has a valid public hostname structure.`
          : 'The hostname uses an IP address or unusual domain structure.',
    },
    {
      label: 'Punycode / lookalike',
      status: punycode ? 'warn' : 'pass',
      detail: punycode
        ? 'Punycode (xn--) detected; inspect every character carefully for lookalike domains.'
        : 'No punycode lookalike encoding detected.',
    },
    {
      label: 'Shortened link',
      status: shortened ? 'warn' : 'pass',
      detail: shortened
        ? `"${hostname}" is a URL shortener that hides the true destination website.`
        : 'Not a known URL-shortening service.',
    },
    {
      label: 'Suspicious URL patterns',
      status: suspiciousPatterns.length > 0 ? 'warn' : 'pass',
      detail:
        suspiciousPatterns.length > 0
          ? suspiciousPatterns.join('; ')
          : 'No embedded credentials, non-standard ports, or obvious brand-impersonation patterns detected.',
    },
  ];

  const hasFail = checks.some((c) => c.status === 'fail');
  const warnCount = checks.filter((c) => c.status === 'warn').length;

  let verdict: SecurityResult['verdict'] = 'NO OBVIOUS TECHNICAL WARNING';
  if (hasFail || suspiciousPatterns.length >= 2 || (internalTarget && !validDomain)) {
    verdict = 'HIGH RISK / UNSAFE TARGET';
  } else if (warnCount > 0) {
    verdict = 'CAUTION ADVISED';
  }

  return {
    url: parsed.toString(),
    https,
    validDomain,
    punycode,
    shortened,
    internalTarget,
    suspiciousPatterns,
    reputationStatus: 'LOCAL_CHECKS_ONLY',
    verdict,
    checks,
    disclaimer: DISCLAIMER,
  };
}
