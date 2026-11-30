import { LocalFareEstimates } from '@/components/local-fare-estimates';
import { ShieldCheck } from 'lucide-react';

export default function FaresPage() {
  return (
    <div className="container section">
      <span className="eyebrow">
        <ShieldCheck size={15} /> Local Fare Estimator
      </span>
      <h1 className="pageHead" style={{ paddingBottom: 6 }}>
        Estimate local transport fares.
      </h1>
      <p className="sectionLead" style={{ marginBottom: 20 }}>
        Check Auto-rickshaw, E-rickshaw, Taxi/Cab, and Local Bus ranges between two points. GoAssure clearly labels
        every value as <b>DEMO</b>, <b>ESTIMATED</b>, or <b>UNAVAILABLE</b> — never presenting estimates as live operator quotes.
      </p>
      <LocalFareEstimates allowLocationInputs />
    </div>
  );
}
