import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { pustRepo } from '../../../../../../../server/db';
import { PersonProfileView } from '../../../../../../components/PersonProfileView';
import { findDepartmentPerson } from '../../../../../../lib/departmentPeople';

export const dynamic = 'force-dynamic';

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

  return (
    <main className="flex-1 bg-[var(--app-bg)]">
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
