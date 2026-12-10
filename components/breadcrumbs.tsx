import { getBreadcrumbs, getPage } from '../lib/page-catalog';

export function Breadcrumbs({ path }: { path: string }) {
  const page = getPage(path);
  if (!page || path === '/') return null;
  return <nav aria-label="Fil d’Ariane" className="breadcrumb"><ol>{getBreadcrumbs(page).map((crumb, index, crumbs) =>
    <li key={crumb.path}>{index > 0 && <span aria-hidden="true">/</span>}{index === crumbs.length - 1
      ? <span aria-current="page">{crumb.label}</span>
      : <a href={crumb.path}>{crumb.label}</a>}</li>
  )}</ol></nav>;
}
