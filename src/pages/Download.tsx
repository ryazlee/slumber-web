import { Link } from 'react-router-dom';
import { StoreBadgePair } from '../components/StoreBadges';
import { homeScreenshots } from '../content/homeScreenshots';
import { useAuth } from '../context/AuthContext';
import '../styles/home.css';
import '../styles/download.css';

const PREVIEW = homeScreenshots[0];

export default function Download() {
  const { session } = useAuth();
  const isLoggedIn = Boolean(session);

  return (
    <div className="home-marketing">
      <section className="m-hero download-hero-simple" aria-labelledby="download-headline">
        <div className="m-hero-inner content-wrap">
          <p className="home-kicker">iOS and Android</p>
          <h1 id="download-headline">Get the app.</h1>
          <p className="home-lead">
            Free on iOS and Android. Post last night from your wearable and see how
            friends actually slept.
          </p>
          <StoreBadgePair className="m-hero-stores" />
          {isLoggedIn ? (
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
          )}

          <div className="download-shot">
            <img
              src={PREVIEW.src}
              alt={PREVIEW.alt}
              width={432}
              height={914}
              decoding="async"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
