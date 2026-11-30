import { EmergencyFinder } from '@/components/emergency-finder';

export default function EmergencyPage() {
  return (
    <div className="container emergencyPage">
      <EmergencyFinder />
      <section className="emergencySafetyNote" aria-label="Emergency safety notice">
        <strong>Important:</strong> SafeTrip is an informational interface. In a real emergency, use the official 112 service or other official emergency channels. SafeTrip does not dispatch responders and cannot guarantee that nearby facility information is current.
      </section>
    </div>
  );
}
