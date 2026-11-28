import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { SectionCopy } from './SectionCopy';
import type { NativeRouteProps } from './registry';

export default function TermsPage({ content, config, route }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path}/>
    <main id="main-content" tabIndex={-1} className="site-container interior terms-page">
      <article className="reading-column">
        <header className="interior-opening"><h1>{content.h1}</h1><p>{content.heroText}</p></header>
        {content.sections.map(section => <section key={section.id} id={section.id}><h2>{section.title}</h2><SectionCopy section={section}/></section>)}
      </article>
    </main>
    <SiteFooter config={config}/>
  </>;
}
