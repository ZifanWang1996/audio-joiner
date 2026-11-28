import { InlineCopy } from './SectionCopy';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '../../lib/ui-strings';
import type { NativeRouteProps } from './registry';
import JoinEditor from './JoinEditor';

export default function HomePage({ config, content, route }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main-content" className="home-main" tabIndex={-1}>
      <div className="home-stage">
        <div className="home-intro"><h1>{content.h1}</h1><p className="lead">{content.heroText}</p></div>
        <JoinEditor t={uiStringsFor(config.language)} />
      </div>
      <div className="home-guide">{content.sections?.map((section, index) => <section key={section.id} id={section.id} className="guide-section">
        <div className={index === 0 ? 'lesson-opening' : 'reading'}><div><h2>{section.title}</h2><p><InlineCopy text={section.body}/></p></div>{index === 0 && <img src="/images/lecture.png" alt="A lecturer addressing the room" width="640" height="360" loading="lazy" />}</div>
        {section.steps && <ol className="guide-steps">{section.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p><InlineCopy text={step.body}/></p></li>)}</ol>}
        {section.items && <ul className="reading details-list">{section.items.map(item => <li key={item.title}><h3>{item.title}</h3><p><InlineCopy text={item.body}/></p></li>)}</ul>}
      </section>)}</div>
      {!!content.faq?.length && <section className="reading page-faq" aria-label="Frequently asked questions">{content.faq.map(item => <details key={item.question}><summary>{item.question}</summary><p><InlineCopy text={item.answer}/></p></details>)}</section>}
    </main>
    <SiteFooter config={config} />
  </>;
}
