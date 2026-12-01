import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'Official Notice Board & Circulars',
  description:
    'Browse verified notices, exam schedules, job and tender circulars, NOC orders, results, and press releases from Pabna University of Science and Technology.',
};

export default function NoticesLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="notices">{children}</PersistentSectionLayout>;
}
