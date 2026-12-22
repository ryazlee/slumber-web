import '../styles/home.css';
import '../styles/contact.css';

const SUPPORT_EMAIL = 'useslumber@gmail.com';

export default function Contact() {
  return (
    <div className="home-marketing">
      <section className="m-hero" aria-labelledby="contact-headline">
        <div className="m-hero-inner content-wrap">
          <p className="home-kicker">Support</p>
          <h1 id="contact-headline">Get in touch.</h1>
          <p className="home-lead">Support, privacy, or just say hi.</p>

          <a className="m-email" href={`mailto:${SUPPORT_EMAIL}`}>
            <span className="m-email-label">Email</span>
            <span className="m-email-address">{SUPPORT_EMAIL}</span>
          </a>
        </div>
      </section>
    </div>
  );
}
