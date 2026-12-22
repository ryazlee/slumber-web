import { Link } from 'react-router-dom';
import HomeHypnogram from '../components/HomeHypnogram';
import HomeScreenshots from '../components/HomeScreenshots';
import { StoreBadgePair } from '../components/StoreBadges';
import { homeScreenshots } from '../content/homeScreenshots';
import { useAuth } from '../context/AuthContext';
import '../styles/home.css';

const DEVICES = [
  {
    name: 'Watch',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6.5" y="5.5" width="11" height="13" rx="3" />
        <path d="M9 5.5V3.25A1.25 1.25 0 0 1 10.25 2h3.5A1.25 1.25 0 0 1 15 3.25V5.5" />
        <path d="M9 18.5v2.25A1.25 1.25 0 0 0 10.25 22h3.5A1.25 1.25 0 0 0 15 20.75V18.5" />
        <path d="M17.5 9.5h1" />
      </svg>
    ),
  },
  {
    name: 'Oura',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="13" r="6.5" />
        <path d="M9.5 4.25h5" />
      </svg>
    ),
  },
  {
    name: 'Garmin',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 4.5 20 18.5H4L12 4.5Z" />
      </svg>
    ),
  },
  {
    name: 'Whoop',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 7.5 7.5 16.5 11.5 9.5 15.5 16.5 19.5 7.5" />
      </svg>
    ),
  },
  {
    name: 'Fitbit',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="5.5" r="1.4" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="12" cy="18.5" r="1.4" />
        <circle cx="8" cy="8.75" r="1.3" />
        <circle cx="8" cy="15.25" r="1.3" />
        <circle cx="16" cy="8.75" r="1.5" />
        <circle cx="16" cy="15.25" r="1.5" />
        <circle cx="19.5" cy="12" r="1.6" />
        <circle cx="4.5" cy="12" r="1.1" />
      </svg>
    ),
  },
  {
    name: 'Pixel',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="6.25" />
        <path d="M10 5.75V3.25A1.25 1.25 0 0 1 11.25 2h1.5A1.25 1.25 0 0 1 14 3.25v2.5" />
        <path d="M10 18.25v2.5A1.25 1.25 0 0 0 11.25 22h1.5A1.25 1.25 0 0 0 14 20.75v-2.5" />
        <path d="M18.25 12h1.25" />
      </svg>
    ),
  },
] as const;

const HERO_FAN = [homeScreenshots[2], homeScreenshots[0], homeScreenshots[4]];

export default function Home() {
  const { session } = useAuth();
  const isLoggedIn = Boolean(session);

  const accountPrompt = isLoggedIn ? (
    <p className="home-login-prompt">
      Already signed in?{' '}
      <Link to="/feed" className="home-login-link">
        See your feed
      </Link>
    </p>
  ) : (
    <p className="home-login-prompt">
      Already have an account?{' '}
      <Link to="/login" className="home-login-link">
        Log in on the web
      </Link>
    </p>
  );

  return (
    <div className="home-marketing">
      <section className="home-hero home-hero--partiful" aria-labelledby="home-headline">
        <div className="home-hero-glow" aria-hidden="true" />
        <div className="home-hero-center content-wrap">
          <span className="home-pill">Free on iOS and Android</span>
          <h1 id="home-headline">
            Sleep socially,{' '}
            <span className="home-headline-accent">together.</span>
          </h1>
          <p className="home-lead">
            Your sleep score isn&apos;t enough. Post last night from your wearable
            and see how friends actually slept.
          </p>
          <div className="home-hero-actions home-hero-actions--center">
            <StoreBadgePair />
            {accountPrompt}
          </div>

          <div className="home-hero-fan" aria-label="Slumber app screenshots">
            {HERO_FAN.map((shot, i) => (
              <div
                key={shot.caption}
                className={`home-fan-phone home-fan-phone--${i === 1 ? 'center' : i === 0 ? 'left' : 'right'}`}
              >
                <img
                  src={shot.src}
                  alt={shot.alt}
                  width={432}
                  height={914}
                  decoding="async"
                  fetchPriority={i === 1 ? 'high' : 'low'}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-devices-band" aria-labelledby="home-devices-title">
        <div className="content-wrap home-devices-inner">
          <p className="home-devices-label" id="home-devices-title">
            Works with
          </p>
          <ul className="home-devices-list">
            {DEVICES.map((device) => (
              <li key={device.name} className="home-device-chip">
                <span className="home-device-icon">{device.icon}</span>
                <span className="home-device-name">{device.name}</span>
              </li>
            ))}
          </ul>
          <p className="home-devices-note">via Apple Health, Health Connect, or Google Health</p>
        </div>
      </section>

      <div className="home-body content-wrap">
        <section className="home-feature-split" aria-labelledby="home-steps-title">
          <div className="home-feature-copy">
            <p className="home-eyebrow">Mornings</p>
            <h2 id="home-steps-title">Share last night with friends</h2>
            <ol className="home-steps-stack">
              <li>
                <span className="home-step-badge home-step-badge--core">01</span>
                <div>
                  <h3>Sync</h3>
                  <p>Last night lands from Apple Health, Health Connect, or Google Health.</p>
                </div>
              </li>
              <li>
                <span className="home-step-badge home-step-badge--rem">02</span>
                <div>
                  <h3>Post</h3>
                  <p>Add a vibe, note, or dream — or turn on auto-publish. On iPhone, the Home Screen widget can post it too.</p>
                </div>
              </li>
              <li>
                <span className="home-step-badge home-step-badge--deep">03</span>
                <div>
                  <h3>Share</h3>
                  <p>Friends see the real night — stages, timing, and optional vibes.</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="home-feature-stage">
            <HomeHypnogram />
          </div>
        </section>

        <HomeScreenshots />

        <section className="home-essentials" aria-labelledby="home-essentials-title">
          <div className="home-section-head home-section-head--center">
            <p className="home-eyebrow">With friends</p>
            <h2 id="home-essentials-title">Built for friends</h2>
          </div>
          <ul className="home-essentials-list">
            <li>
              <span className="home-essential-dot home-essential-dot--core" aria-hidden="true" />
              <strong>Feed</strong>
              <span>Nights and naps as they land — hypnograms, vibes, dreams, PRs.</span>
            </li>
            <li>
              <span className="home-essential-dot home-essential-dot--deep" aria-hidden="true" />
              <strong>Stats</strong>
              <span>This week, the last 30 days, who sleeps like you, and a monthly recap.</span>
            </li>
            <li>
              <span className="home-essential-dot home-essential-dot--rem" aria-hidden="true" />
              <strong>Compare</strong>
              <span>Your sleep next to theirs, not a random population score.</span>
            </li>
            <li>
              <span className="home-essential-dot home-essential-dot--accent" aria-hidden="true" />
              <strong>Challenges, clubs &amp; boards</strong>
              <span>Race for sleep logged, keep a room for your people, and rank wearable nights.</span>
            </li>
            <li>
              <span className="home-essential-dot home-essential-dot--awake" aria-hidden="true" />
              <strong>Privacy</strong>
              <span>Mutual friends by default. Private posts, blurred dreams, block anytime.</span>
            </li>
          </ul>
        </section>

        <section className="home-closing" aria-labelledby="home-closing-title">
          <div className="home-closing-panel">
            <p className="home-eyebrow">Get started</p>
            <h2 id="home-closing-title">Ready for tonight?</h2>
            <p className="home-closing-sub">
              Free on iOS and Android. Sync your wearable and see how your friends actually slept.
            </p>
            <StoreBadgePair className="home-closing-stores" />
            {accountPrompt}
          </div>
        </section>
      </div>
    </div>
  );
}
