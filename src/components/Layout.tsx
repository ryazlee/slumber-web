import { useEffect, type MouseEvent } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';

const base = import.meta.env.BASE_URL;

function scrollToTop() {
  window.scrollTo(0, 0);
}

function scrollFooterLinkToTop(event: MouseEvent<HTMLElement>) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest('a');
  if (!link || link.target === '_blank') return;
  scrollToTop();
}

export default function Layout() {
  const location = useLocation();

  useEffect(() => {
    scrollToTop();
  }, [location.pathname, location.search]);

  return (
    <>
      <main className="site-main marketing-canvas">
        <Outlet />
      </main>

      <footer className="site-footer" onClick={scrollFooterLinkToTop}>
        <div className="site-footer-inner content-wrap">
          <div className="site-footer-brand">
            <Link to="/" className="site-footer-lockup">
              <img src={`${base}moon.png`} alt="" width={28} height={28} />
              <span>Slumber</span>
            </Link>
            <p>Sleep socially, together.</p>
          </div>
          <div className="site-footer-cols">
            <nav aria-label="Product">
              <p>Product</p>
              <Link to="/download">Download</Link>
              <Link to="/login">Log in</Link>
            </nav>
            <nav aria-label="Company">
              <p>Company</p>
              <Link to="/home">About</Link>
              <Link to="/contact">Contact</Link>
            </nav>
            <nav aria-label="Legal">
              <p>Legal</p>
              <Link to="/privacy">Privacy</Link>
              <Link to="/terms">Terms</Link>
              <Link to="/prize-drawing-rules">Prize drawings</Link>
              <Link to="/delete-account">Delete account</Link>
              <Link to="/delete-data">Delete data</Link>
            </nav>
          </div>
        </div>
        <div className="site-footer-base content-wrap">
          <span>© {new Date().getFullYear()} Slumber</span>
          <span className="site-footer-credit">
            Built by{' '}
            <a href="https://ryazlee.github.io/contact" target="_blank" rel="noopener noreferrer">
              Ryab
            </a>{' '}
            🐸
          </span>
        </div>
      </footer>
    </>
  );
}
