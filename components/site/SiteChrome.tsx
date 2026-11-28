import type { SiteConfig } from '../../lib/site-config';
import { uiStringsFor } from '../../lib/ui-strings';

type ChromeProps = { config: SiteConfig; currentPath?: string };
const normalize = (path: string) => path.replace(/\/$/, '') || '/';

export function SiteHeader({ config, currentPath = '/' }: ChromeProps) {
  const t = uiStringsFor(config.language);
  return <>
    <a className="skip-link" href="#main-content">{t.skip}</a>
    <header className="site-header">
      <a href="/" className="brand">{config.brandLogo && <img src={config.brandLogo} alt="" width="32" height="32"/>}{config.brandName}</a>
      <nav aria-label={t.navigation}>{config.nav.filter(link => link.href !== '/').map(link => <a key={link.href} href={link.href} aria-current={normalize(currentPath) === normalize(link.href) ? 'page' : undefined}>{link.label}</a>)}</nav>
      {config.runtimeRequirements?.requiresAuth && <a className="sign-in" href="/api/auth/google/start" data-shipsite-google-login>{t.signIn}</a>}
    </header>
  </>;
}

export function SiteFooter({ config }: ChromeProps) {
  const t = uiStringsFor(config.language);
  return <div className="footer-band"><footer className="site-footer">
    <div><a href="/" className="brand">{config.brandLogo && <img src={config.brandLogo} alt="" width="32" height="32"/>}{config.brandName}</a>{config.footerNote && <p>{config.footerNote}</p>}</div>
    <nav aria-label={t.footerNavigation}>{config.footerGroups?.map(group => <div key={group.title}><h2>{group.title}</h2><ul>{group.links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul></div>)}</nav>
  </footer></div>;
}
