import { SecurityCheck } from '@/components/security-check';

export default function Security() {
  return (
    <div className="container section">
      <div className="twoCol">
        <div>
          <span className="eyebrow">🔐 Digital Security Check</span>
          <h1 className="pageHead" style={{ paddingBottom: 5 }}>
            Check before you pay.
          </h1>
          <p className="sectionLead">
            GoAssure flags basic technical warning signs on booking links without claiming that a domain is completely safe
            or malware-free.
          </p>
          <SecurityCheck />
        </div>
        <div className="card">
          <h2>Travel scam awareness</h2>
          <div className="list">
            <div className="listItem">
              <b>Verify official operator domains</b>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                Watch out for misspelled brand names (e.g., extra hyphens or unusual `.xyz` / `.top` endings).
              </p>
            </div>
            <div className="listItem">
              <b>Be cautious with shortened links</b>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                Links from bit.ly or tinyurl hide the final destination domain before you click.
              </p>
            </div>
            <div className="listItem">
              <b>Never share OTPs or UPI PINs</b>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                No genuine travel support agent or refund team needs your OTP or UPI PIN to send money.
              </p>
            </div>
            <div className="listItem">
              <b>Inspect unrealistic discounts</b>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                Verify sudden flash hotel or ticket offers directly on the official airline, railway, or hotel website.
              </p>
            </div>
            <div className="listItem">
              <b>Check HTTPS & payment policies</b>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                Avoid entering card details on plain HTTP pages or unverified redirect links.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
