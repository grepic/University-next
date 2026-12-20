import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { t, type Lang } from '@/lib/i18n';
import { localSource } from '@/lib/lang';
import { SLIDE_SECTION } from '@/lib/sections';
import { SlidesControls } from './SlidesControls';

/** Home page slides. Without JavaScript every slide is listed; with it, one at a time. */
export async function Slides({ lang }: { lang: Lang }) {
  const c = siteConfig();
  if (!c.slides) return null;
  const slides = await (await localSource()).list(SLIDE_SECTION, { limit: 8 });
  if (!slides.length) return null;
  return (
    <section className="uni-slides wrap" aria-roledescription="carousel" aria-label={t(lang, 'highlights')} data-autoplay={c.slidesAutoplay ? '1' : '0'}>
      <ul>
        {slides.map((s, i) => (
          <li key={s.id} className="uni-slide" aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`}>
            {s.fields.image && /^https?:\/\//.test(s.fields.image) && (
              // Images come from the site's own CMS; sizes vary, so a plain img keeps them as uploaded.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.fields.image} alt={s.fields.alt ?? ''} />
            )}
            <div className="uni-slide-text">
              <h2>{s.title}</h2>
              {s.summary && <p>{s.summary}</p>}
              {s.fields.link && /^(https:\/\/|\/)/.test(s.fields.link) && <Link className="button" href={s.fields.link}>{s.fields.link_text || t(lang, 'learnMore')}</Link>}
            </div>
          </li>
        ))}
      </ul>
      {slides.length > 1 && <SlidesControls autoplay={c.slidesAutoplay} labels={{ prev: t(lang, 'previous'), next: t(lang, 'next'), pause: t(lang, 'pause'), play: t(lang, 'play') }} />}
    </section>
  );
}
