'use client';

import { useState } from 'react';
import type { PageContent, PageSection } from '../../lib/content';
import type { UiStrings } from '../../lib/ui-strings';
import { InlineCopy } from './SectionCopy';

export default function PriceTiers({ section, ctas, sales, t }: { section: PageSection; ctas: PageContent['ctas']; sales: boolean; t: UiStrings }) {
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
        <p><strong className="price-figure">{price}</strong>{rest?.startsWith('.') ? null : rest?.split('.')[0]}</p>
        <p><InlineCopy text={rest?.slice(rest.indexOf('.') + 1).trim() ?? ''}/></p>
        {cta && (i === 0 ? <a className="button page-primary" href={cta.href}>{cta.label}</a> : sales && <a className="button" data-shipsite-checkout data-product={cta.product} href={`/api/pay/checkout?plan=${encodeURIComponent(cta.product ?? '')}`}>{cta.label}</a>)}
      </article>;
    })}</div>
    {!sales && <p className="sales-note">{t.salesPaused}</p>}
  </>;
}
