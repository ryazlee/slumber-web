import type { StageSegment } from '../lib/types';
import PostStageMetrics from './post/PostStageMetrics';
import PostVibe from './post/PostVibe';
import SleepTimelineBar from './SleepTimelineBar';

/** Sample overnight matching a typical good night (~7h 12m asleep). */
const HOME_DEMO_SEGMENTS: StageSegment[] = [
  { type: 'CORE', minutes: 28 },
  { type: 'DEEP', minutes: 42 },
  { type: 'CORE', minutes: 36 },
  { type: 'REM', minutes: 48 },
  { type: 'AWAKE', minutes: 7 },
  { type: 'CORE', minutes: 40 },
  { type: 'DEEP', minutes: 32 },
  { type: 'CORE', minutes: 34 },
  { type: 'REM', minutes: 44 },
  { type: 'AWAKE', minutes: 5 },
  { type: 'CORE', minutes: 46 },
  { type: 'DEEP', minutes: 14 },
  { type: 'CORE', minutes: 36 },
  { type: 'REM', minutes: 32 },
];

const HOME_DEMO_STAGES = {
  coreMinutes: 220,
  deepMinutes: 88,
  remMinutes: 124,
  awakeMinutes: 12,
  awakeEvents: 2,
} as const;

export default function HomeHypnogram() {
  return (
    <article className="post-card home-night-card" aria-label="Example sleep post">
      <div className="home-night-head">
        <span className="home-night-avatar" aria-hidden="true">A</span>
        <div className="home-night-author">
          <span className="home-night-handle">@alex</span>
          <span className="home-night-meta">Last night · 2h ago</span>
        </div>
        <span className="home-night-device">Apple Watch</span>
      </div>

      <p className="home-night-title">Early night, no phone</p>

      <div className="post-hypno-wrap home-hypnogram">
        <div className="post-sleep-hero">
          <div className="post-sleep-hero-lead">
            <div className="post-sleep-hero-main">
              <span className="post-sleep-duration">7h 12m</span>
            </div>
          </div>
          <PostVibe vibe="CHARGED" showLabel />
        </div>

        <p className="post-schedule-meta">10:42 PM → 6:31 AM · 7h 49m in bed</p>

        <SleepTimelineBar
          segments={HOME_DEMO_SEGMENTS}
          bedtime="10:42 PM"
          wakeTime="6:31 AM"
          variant="card"
          showClockLabels={false}
        />

        <div className="home-hypno-breakdown">
          <PostStageMetrics data={HOME_DEMO_STAGES} scrollable />
        </div>
      </div>

      <div className="home-night-footer" aria-hidden="true">
        <span>🫶 6</span>
        <span>💬 2</span>
      </div>
    </article>
  );
}
