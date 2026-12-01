import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'About PUST',
  description:
    'History, vision, mission, and institutional heritage of Pabna University of Science and Technology (PUST), established under Act No. 43 of 2001.',
};

export default function AboutLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="about">{children}</PersistentSectionLayout>;
}
