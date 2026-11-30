'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Globe2, ShieldAlert } from 'lucide-react';
import type { SecurityResult } from '@/lib/security';

export function SecurityCheck() {
  const [url, setUrl] = useState('https://www.irctc.co.in/');
  const [result, setResult] = useState<SecurityResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const r = await fetch('/api/security-check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await r.json();
      if (!r.ok && data.error) {
        setError(data.error);
        return;
      }
      setResult(data as SecurityResult);
    } catch {
      setError('Unable to reach the security check service right now.');
    } finally {
      setLoading(false);
    }
  }

  const domain = (() => {
    try {
      return new URL(result?.url || url).hostname;
    } catch {
      return 'Unable to parse domain';
    }
  })();

  const status =
    result?.verdict === 'NO OBVIOUS TECHNICAL WARNING'
      ? 'caution'
      : result?.verdict === 'INVALID URL' || result?.verdict === 'HIGH RISK / UNSAFE TARGET'
        ? 'danger'
        : 'warning';

  return (
    <div className="securityTool card">
      <span className="demo">TECHNICAL SIGNALS · NOT A COMPLETE MALWARE SCAN OR SAFETY GUARANTEE</span>
      <h2>Check a travel or booking link</h2>
      <p className="muted">
        GoAssure stays on this page while inspecting HTTPS, domain structure, shortened links, and suspicious URL
        patterns. Passing basic checks does <b>not</b> prove a website is authentic or malware-free.
      </p>

      <form onSubmit={check}>
        <div className="field">
          <label htmlFor="travel-url">TRAVEL / BOOKING URL</label>
          <input
            id="travel-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://official-provider.example"
            required
          />
        </div>
        <button className="button" style={{ marginTop: 12 }} disabled={loading}>
          {loading ? 'Checking…' : 'Run Security Check'}
        </button>
      </form>

      {error && (
        <div className="emergencyNotice" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}

      {result && (
        <div className="securityReport" aria-live="polite">
          <div className={'verdictBanner ' + status}>
            {status === 'caution' ? <CheckCircle2 /> : status === 'danger' ? <ShieldAlert /> : <AlertTriangle />}
            <div>
              <span>GoAssure technical check result</span>
              <b>{result.verdict}</b>
            </div>
          </div>

          <div className="domainPreview">
            <Globe2 size={18} />
            <div>
              <small>DESTINATION DOMAIN</small>
              <b>{domain}</b>
              <span>{result.url}</span>
            </div>
            {result.verdict !== 'INVALID URL' && !result.internalTarget && (
              <a
                className="iconLink"
                href={result.url}
                target="_blank"
                rel="noreferrer"
                aria-label="Open checked external link"
                title="Open external link in a new tab"
              >
                <ExternalLink size={17} />
              </a>
            )}
          </div>

          <div className="checkGrid">
            {result.checks?.map((c) => (
              <div className="securityCheckRow" key={c.label}>
                <div className={'status ' + c.status}>
                  {c.status === 'pass' ? '✓' : c.status === 'warn' ? '⚠' : '✕'} {c.label}
                </div>
                <p className="small muted">{c.detail}</p>
              </div>
            ))}
          </div>

          <div className="safety">
            <b>Reputation & disclaimer</b>
            <p className="small" style={{ marginBottom: 4 }}>
              Status:{' '}
              <b>
                {result.reputationStatus === 'LOCAL_CHECKS_ONLY'
                  ? 'Local URL & DNS heuristic checks only (Google Safe Browsing API not configured)'
                  : result.reputationStatus}
              </b>
            </p>
            <p className="small" style={{ marginBottom: 0 }}>
              {result.disclaimer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
