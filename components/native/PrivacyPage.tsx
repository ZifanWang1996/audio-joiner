import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { InlineCopy, SectionCopy } from './SectionCopy';
import type { NativeRouteProps } from './registry';

export default function PrivacyPage({ content, config, route }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path}/>
    <main id="main-content" tabIndex={-1} className="site-container interior privacy-page">
      <section data-copy="opening" className="interior-opening"><h1>{content.h1}</h1><p><InlineCopy text={content.heroText ?? ""}/></p></section>
      <div className="privacy-index">{content.sections.map(section => <section id={section.id} key={section.id} className="privacy-entry">
        <h2>{section.title}</h2><div><SectionCopy section={section}/></div>
      </section>)}</div>
    </main>
    <SiteFooter config={config}/>
  </>;
}
