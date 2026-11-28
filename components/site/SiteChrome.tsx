'use client';

import { usePathname } from 'next/navigation';
import { languageSwitcherLinks, normalizeRoutePath, siteConfig, type SiteConfig } from '@/lib/site-config';
import { uiStringsFor } from '@/lib/ui-strings';
import './workbench.css';

function Brand({ config }: { config: SiteConfig }) {
  return <a className="bench-brand" href="/">{config.brandLogo && <img className="brand-logo" src={config.brandLogo} alt="" aria-hidden="true" width="34" height="34"/>}<span>{config.brandName}</span></a>;
}

export function SiteHeader({ config = siteConfig, locales, currentLocale, currentPath }: { config?: SiteConfig; locales?: unknown[]; currentLocale?: string; currentPath?: string } = {}) {
  const path = usePathname() || currentPath || '/';
  const t = uiStringsFor(currentLocale || config.language);
  const link = ({ href, label }: { href: string; label: string }) => <a key={href} href={href} aria-current={normalizeRoutePath(path) === normalizeRoutePath(href) ? 'page' : undefined}>{label}</a>;
  const strip = <>{config.nav.map(link)}{config.navGroups?.map(group => <details className="nav-group" key={group.label}><summary>{group.label}</summary><div>{group.items.map(link)}</div></details>)}{Boolean(config.locales?.length || locales?.length) && languageSwitcherLinks(path).map(item => <a key={item.code} href={item.href} hrefLang={item.code} lang={item.code} aria-current={normalizeRoutePath(path) === normalizeRoutePath(item.href) ? 'page' : undefined}>{item.label}</a>)}</>;
  return <><a className="bench-skip" href="#main">{t.skip}</a><header className="bench-header"><Brand config={config}/><nav aria-label={t.navigation}><div className="bench-strip">{strip}</div><details className="bench-mobile"><summary>{t.navigation}</summary><div>{strip}</div></details></nav></header></>;
}

export function SiteFooter({ config = siteConfig }: { config?: SiteConfig } = {}) {
  const t = uiStringsFor(config.language);
  return <footer className="bench-footer"><div><Brand config={config}/>{config.footerNote && <p>{config.footerNote}</p>}<a href="https://shipsite.ai">Shipsite.ai</a></div><nav className="footer-groups" aria-label={t.footerNavigation}>{config.footerGroups?.map(group => <div className="footer-group" key={group.title}><h2>{group.title}</h2><ul>{group.links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul></div>)}</nav></footer>;
}
