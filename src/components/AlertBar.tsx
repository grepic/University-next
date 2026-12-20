import type { Alert } from '@/lib/types';

export function AlertBar({ alerts }: { alerts: Alert[] }) {
  if (!alerts.length) return null;
  const top = alerts[0].severity;
  return (
    <div className={`alert-bar alert-${top}`} role={top === 'emergency' ? 'alert' : 'status'}>
      <div className="wrap">
        <ul>
          {alerts.map((a, i) => (
            <li key={i}>{a.link ? <a href={a.link}>{a.title}</a> : a.title}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
