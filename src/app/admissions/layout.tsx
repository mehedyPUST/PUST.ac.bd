import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'Admissions & GST Intake',
  description:
    'Undergraduate GST admission units, graduate M.Sc./MBA programs, evening programs, eligibility checker, and admission inquiry desk at PUST.',
};

export default function AdmissionsLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="admissions">{children}</PersistentSectionLayout>;
}
