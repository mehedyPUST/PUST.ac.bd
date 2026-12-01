import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'Academics & Departments',
  description:
    'Explore 5 faculties, 21 academic departments, undergraduate and graduate degree programs, scholarships, journals, and academic calendar at PUST.',
};

export default function AcademicsLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="academics">{children}</PersistentSectionLayout>;
}
