import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'University Governance & Statutes',
  description:
    'PUST Act No. 43 of 2001, Regent Board, Academic Council, Finance Committee, and Academic Ordinances of Pabna University of Science and Technology.',
};

export default function GovernanceLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="governance">{children}</PersistentSectionLayout>;
}
