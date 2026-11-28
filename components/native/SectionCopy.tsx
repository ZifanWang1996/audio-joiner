import type { PageSection } from '../../lib/content';

export function InlineCopy({ text }: { text: string }) {
  return <>{text.split(/(\[[^\]]+\]\((?:https?:\/\/|\/(?!\/))[^)]*\))/g).map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return link ? <a key={i} href={link[2]}>{link[1]}</a> : part;
  })}</>;
}

export function SectionCopy({ section }: { section: PageSection }) {
  return <>
    {section.body && <p><InlineCopy text={section.body}/></p>}
    {section.items?.length ? <ul className="section-items">{section.items.map(item => <li key={item.title}><h3>{item.title}</h3><p><InlineCopy text={item.body}/></p></li>)}</ul> : null}
  </>;
}
