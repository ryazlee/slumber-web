import { Link } from 'react-router-dom';
import '../styles/home.css';

export default function NotFound() {
  return (
    <div className="home-marketing">
      <section className="m-hero" aria-labelledby="not-found-headline">
        <div className="m-hero-inner content-wrap">
          <p className="home-kicker">404</p>
          <h1 id="not-found-headline">Page not found.</h1>
          <p className="home-lead">
            That link doesn&apos;t go anywhere. Head home, or download the app
            and share sleep with friends.
          </p>
          <div className="m-hero-actions">
            <Link to="/" className="home-cta home-cta--primary">
              Go home
            </Link>
            <Link to="/download" className="home-cta home-cta--secondary">
              Download
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
