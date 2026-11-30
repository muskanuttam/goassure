'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '/trip', label: 'Plan Trip' },
  { href: '/fares', label: 'Fares' },
  { href: '/safety', label: 'Safety' },
  { href: '/news', label: 'News' },
  { href: '/accommodation', label: 'Accommodation' },
  { href: '/experiences', label: 'Experiences' },
  { href: '/security', label: 'Security' },
  { href: '/emergency', label: 'Emergency' },
  { href: '/profile', label: 'Profile' },
];

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="nav">
      <div className="navin">
        <Link href="/" className="logo" onClick={() => setOpen(false)}>
          <ShieldCheck size={20} style={{ verticalAlign: '-4px', marginRight: 5 }} />
          GoAssure
          <small>TRAVEL SMARTER. TRAVEL SAFER.</small>
        </Link>

        <nav className="links" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={pathname === item.href ? { color: 'var(--brand)', fontWeight: 800 } : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/trip" className="button navCta">
            Plan a trip
          </Link>
          <button
            type="button"
            className="mobileMenuBtn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mobileNavDrawer" aria-label="Mobile navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={pathname === item.href ? 'mobileNavActive' : undefined}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/guide" onClick={() => setOpen(false)}>
            User Guide
          </Link>
        </nav>
      )}
    </header>
  );
}
