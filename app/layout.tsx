import Link from 'next/link';
import './globals.css';
import { Nav } from '@/components/nav';

export const metadata = {
  title: 'GoAssure (SafeTrip) — Travel smarter. Travel safer.',
  description: 'Safety-focused travel planning and recommendation platform scoped around NIT Kurukshetra and beyond.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main>{children}</main>
        <footer className="footer">
          <div>
            <b>GoAssure</b>
            <span>Travel smarter. Travel safer.</span>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link href="/guide">User Guide</Link>
            <Link href="/methodology">Methodology</Link>
            <Link href="/emergency">Emergency (112)</Link>
            <p style={{ margin: 0 }}>Informational safety insights only. Not a guarantee of personal safety.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
