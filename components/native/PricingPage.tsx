import { InlineCopy } from './SectionCopy';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '../../lib/ui-strings';
import PriceTiers from './PriceTiers';
import { SectionCopy } from './SectionCopy';
import type { NativeRouteProps } from './registry';

export default function PricingPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return <>
    <SiteHeader config={config} currentPath={route.path}/>
    <main id="main-content" tabIndex={-1} className="site-container interior pricing-page">
      <header className="interior-opening"><h1>{content.h1}</h1><p className="lead">{content.heroText}</p></header>
      {content.sections.map(section => <section key={section.id} id={section.id} className="pricing-section">
        <h2>{section.title}</h2>
        {section.id === 'plans' ? <><p>{section.body}</p><PriceTiers t={t} section={section} ctas={content.ctas} sales={false}/></> : <SectionCopy section={section}/>}
        {section.table && <div className="comparison-scroll" tabIndex={0} role="region" aria-label={section.title}>
          <table><thead><tr>{section.table.columns.map((column, i) => <th key={i} scope="col">{column}</th>)}</tr></thead><tbody>{section.table.rows.map((row,i) => <tr key={i}>{row.cells.map((cell,j) => j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>)}</tr>)}</tbody></table>
          {section.table.lastCheckedAt && <p>{t.checked}: <time dateTime={section.table.lastCheckedAt}>{new Intl.DateTimeFormat(config.language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(section.table.lastCheckedAt))}</time></p>}
        </div>}
        {section.id === 'faq' && content.faq?.map(item => <details key={item.question}><summary>{item.question}</summary><p><InlineCopy text={item.answer}/></p></details>)}
      </section>)}
    </main>
    <SiteFooter config={config}/>
  </>;
}
