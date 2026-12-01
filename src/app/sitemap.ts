import type { MetadataRoute } from 'next';
import { pustRepo } from '../../server/db';
import { NAV_GROUPS } from '../lib/routes';

export const dynamic = 'force-dynamic';

const APP_ORIGIN = (() => {
  const candidate =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://pust.ac.bd';
  try {
    return new URL(candidate).origin;
  } catch {
    return 'https://pust.ac.bd';
  }
})();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPaths = new Set<string>([
    '/',
    '/notices',
    '/gallery',
    '/career',
    '/verify',
    ...NAV_GROUPS.flatMap((group) => [
      group.defaultRoute,
      ...group.items.map((item) => item.route),
    ]),
  ]);

  let departmentPaths: string[] = [];
  try {
    await pustRepo.init();
    const departments = await pustRepo.listDepartments();
    departmentPaths = departments.map(
      (dept) => `/academics/departments/${encodeURIComponent(dept.code.toLowerCase())}`
    );
  } catch {
    departmentPaths = [];
  }

  const allPaths = Array.from(new Set([...staticPaths, ...departmentPaths]));

  return allPaths.map((path) => ({
    url: `${APP_ORIGIN}${path}`,
    lastModified: now,
    changeFrequency:
      path === '/' || path.startsWith('/notices')
        ? 'daily'
        : path.startsWith('/academics/departments/')
        ? 'weekly'
        : 'monthly',
    priority:
      path === '/'
        ? 1.0
        : path === '/admissions' ||
          path === '/notices' ||
          path === '/academics/departments' ||
          path === '/verify'
        ? 0.9
        : path.startsWith('/academics/departments/')
        ? 0.8
        : 0.7,
  }));
}
