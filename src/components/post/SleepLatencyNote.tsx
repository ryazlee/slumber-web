import { formatClockTimeWithSeconds, formatDurationSeconds } from '../../lib/format';

type Props = {
  seconds: number;
  lightsOutAt?: string | null;
  variant: 'card' | 'detail';
};

export default function SleepLatencyNote({ seconds, lightsOutAt, variant }: Props) {
  const start = lightsOutAt ? new Date(lightsOutAt) : null;
  const onset = start ? new Date(start.getTime() + seconds * 1000) : null;
  const clocks = variant === 'detail'
    && start
    && onset
    && !Number.isNaN(start.getTime())
    && !Number.isNaN(onset.getTime())
    ? `${formatClockTimeWithSeconds(start)} → ${formatClockTimeWithSeconds(onset)}`
    : null;

  return (
    <div className={`post-sleep-latency${variant === 'detail' ? ' post-sleep-latency--detail' : ''}`}>
      <span className="post-sleep-latency-line">
        {'Asleep in '}
        <span className="post-sleep-latency-time">{formatDurationSeconds(seconds)}</span>
      </span>
      {clocks ? <span className="post-sleep-latency-clocks">{clocks}</span> : null}
    </div>
  );
}
