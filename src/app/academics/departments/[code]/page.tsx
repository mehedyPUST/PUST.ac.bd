import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pustRepo } from '../../../../../server/db';
import { DepartmentDetailView } from '../../../../components/DepartmentDetailView';
import DepartmentDetailLoading from './loading';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
  await pustRepo.init();
  const dept = await pustRepo.getDepartmentByCode(normalizedCode);

  if (!dept) {
    return {
      title: 'Department Not Found',
    };
  }

  const title = `Department of ${dept.name} (${dept.code})`;
  const description =
    dept.overview?.slice(0, 180) ||
    `Academic programs, faculty directory, laboratories, and notices for the Department of ${dept.name} at Pabna University of Science and Technology (PUST).`;

  return {
    title,
    description,
    alternates: {
      canonical: `/academics/departments/${encodeURIComponent(dept.code.toLowerCase())}`,
    },
    openGraph: {
      title: `${title} · PUST`,
      description,
      url: `/academics/departments/${encodeURIComponent(dept.code.toLowerCase())}`,
    },
  };
}

export default async function DepartmentPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();

  await pustRepo.init();
  const matched = await pustRepo.getDepartmentByCode(normalizedCode);

  if (!matched) {
    notFound();
  }

  const departmentJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: `Department of ${matched.name} (${matched.code})`,
    description: matched.overview,
    parentOrganization: {
      '@type': 'CollegeOrUniversity',
      name: 'Pabna University of Science and Technology',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(departmentJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Suspense fallback={<DepartmentDetailLoading />}>
        <DepartmentDetailView code={matched.code} initialDepartment={matched} />
      </Suspense>
    </>
  );
}
