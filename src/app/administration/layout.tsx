import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PersistentSectionLayout } from '../../components/SectionRouteViews';

export const metadata: Metadata = {
  title: 'Administration & Offices',
  description:
    'Directory of executive leadership, Registrar Office, Controller of Examinations, ICT Cell, IQAC, residential halls, and all 33 administrative units at PUST.',
};

export default function AdministrationLayout({ children }: { children: ReactNode }) {
  return <PersistentSectionLayout section="administration">{children}</PersistentSectionLayout>;
}
