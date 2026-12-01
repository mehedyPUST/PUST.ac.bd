import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'Campus Facilities & Services',
  description:
    'Central Library, residential halls, campus medical center, student transport pool, and ICT digital services at Pabna University of Science and Technology.',
};

export default function FacilitiesLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="facilities">{children}</PersistentSectionLayout>;
}
