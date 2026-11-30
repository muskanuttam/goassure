import './globals.css';
import { Nav } from '@/components/nav';

export const metadata = { title: 'SafeTrip — Travel smarter. Travel safer.', description: 'Safety-first travel planning around NIT Kurukshetra.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Nav/><main>{children}</main><footer className="footer"><div><b>SafeTrip</b><span>Travel smarter. Travel safer.</span></div><p>Informational safety insights only. Not a guarantee of personal safety.</p></footer></body></html>;
}
