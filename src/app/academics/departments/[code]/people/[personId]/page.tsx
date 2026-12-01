import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { pustRepo } from '../../../../../../../server/db';
import { PersonProfileView } from '../../../../../../components/PersonProfileView';
import { findDepartmentPerson } from '../../../../../../lib/departmentPeople';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string; personId: string }>;
}): Promise<Metadata> {
  const { code, personId } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
  const normalizedPersonId = decodeURIComponent(personId).trim();

  await pustRepo.init();
  const department = await pustRepo.getDepartmentByCode(normalizedCode);
  const matched = department ? findDepartmentPerson(department, normalizedPersonId) : null;

  if (!department || !matched) {
    return {
      title: 'Faculty Profile Not Found',
    };
  }

  const { person } = matched;
  const title = `${person.name} — ${person.designation} (${department.code})`;
  const description =
    person.bio?.slice(0, 180) ||
    person.researchArea ||
    person.qualification ||
    `${person.designation}, Department of ${department.name}, Pabna University of Science and Technology (PUST).`;

  return {
    title,
    description,
    alternates: {
      canonical: `/academics/departments/${encodeURIComponent(department.code.toLowerCase())}/people/${encodeURIComponent(normalizedPersonId)}`,
    },
    openGraph: {
      title: `${title} · PUST`,
      description,
    },
  };
}

export default async function DepartmentPersonPage({
  params,
}: {
  params: Promise<{ code: string; personId: string }>;
}) {
  const { code, personId } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
  const normalizedPersonId = decodeURIComponent(personId).trim();

  await pustRepo.init();
  const department = await pustRepo.getDepartmentByCode(normalizedCode);

  if (!department) {
    notFound();
  }

  const matched = findDepartmentPerson(department, normalizedPersonId);
  if (!matched) {
    notFound();
  }

  const deptHref = `/academics/departments/${encodeURIComponent(department.code.toLowerCase())}`;
  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: matched.person.name,
    jobTitle: matched.person.designation,
    affiliation: {
      '@type': 'EducationalOrganization',
      name: `Department of ${department.name}, Pabna University of Science and Technology`,
    },
    ...(matched.person.emails?.[0]?.value ? { email: matched.person.emails[0].value } : {}),
  };

  return (
    <main className="flex-1 bg-[var(--app-bg)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <section className="pust-container py-8 lg:py-12">
        <div className="max-w-5xl mx-auto space-y-6">
          <div>
            <Link
              href={deptHref}
              className="min-h-[40px] inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to Department of {department.name} ({department.code})</span>
            </Link>
          </div>

          <PersonProfileView
            person={matched.person}
            department={department}
            roleCategory={matched.roleCategory}
          />
        </div>
      </section>
    </main>
  );
}
