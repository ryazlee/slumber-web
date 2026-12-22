import { homeScreenshots } from '../content/homeScreenshots';

export default function HomeScreenshots() {
  return (
    <section className="home-screenshots" aria-labelledby="home-screenshots-title">
      <div className="home-section-head">
        <p className="home-eyebrow">App preview</p>
        <h2 id="home-screenshots-title">Inside the app</h2>
      </div>

      <div className="home-screenshot-scroll" tabIndex={0}>
        {homeScreenshots.map((shot) => (
          <figure key={shot.caption} className="home-screenshot-item">
            <div className="home-screenshot-frame">
              <img
                src={shot.src}
                alt={shot.alt}
                loading="lazy"
                decoding="async"
                width={432}
                height={914}
              />
            </div>
            <figcaption className="home-screenshot-caption">
              <strong>{shot.caption}</strong>
              <span>{shot.description}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
