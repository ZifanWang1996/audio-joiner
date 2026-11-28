import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '../../lib/ui-strings';
import ContactForm from './ContactForm';
import { SectionCopy } from './SectionCopy';
import type { NativeRouteProps } from './registry';

export default function ContactPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return <>
    <SiteHeader config={config} currentPath={route.path}/>
    <main id="main-content" tabIndex={-1} className="site-container interior contact-page">
      <header className="interior-opening"><h1>{content.h1}</h1><p className="lead">{content.heroText}</p></header>
      <div className="contact-grid">
        <ContactForm t={t}/>
        <aside className="contact-help">
          {content.sections.map(section => <section key={section.id} id={section.id}><h2>{section.title}</h2><SectionCopy section={section}/></section>)}
          <a href="/">{config.brandName}</a>
        </aside>
      </div>
    </main>
    <SiteFooter config={config}/>
  </>;
}
