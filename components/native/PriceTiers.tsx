'use client';

import { useState } from 'react';
import type { PageContent, PageSection } from '../../lib/content';
import type { UiStrings } from '../../lib/ui-strings';
import { InlineCopy } from './SectionCopy';

export default function PriceTiers({ section, ctas, t }: { section: PageSection; ctas: PageContent['ctas']; t: UiStrings }) {
  const [yearly, setYearly] = useState(false);
  return <>
    <fieldset className="billing-switch">
      <legend>{t.billingSchedule}</legend>
      <label><input type="radio" name="billing" checked={!yearly} onChange={() => setYearly(false)}/>{t.billingMonth}</label>
      <label><input type="radio" name="billing" checked={yearly} onChange={() => setYearly(true)}/>{t.billingYear}</label>
    </fieldset>
    <div className="price-tiers">{section.items?.map((item, i) => {
      const [price, rest] = item.body.split(/^([^ ]+)/).slice(1);
      const cta = ctas[i];
      return <article key={i} className="price-tier" hidden={i > 0 && (i === 2) !== yearly}>
        <h3>{item.title}</h3>
        {i === 0 && <p><strong className="price-figure">{price}</strong>{rest?.startsWith('.') ? null : rest?.split('.')[0]}</p>}
        <p><InlineCopy text={rest?.slice(rest.indexOf('.') + 1).trim() ?? ''}/></p>
        {i === 0 && cta ? <a className="button page-primary" href="/">{cta.label}</a> : i > 0 ? <p className="sales-note">{t.proComingSoon}</p> : null}
      </article>;
    })}</div>
  </>;
}
