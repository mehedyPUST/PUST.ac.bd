import type { Metadata } from 'next';
import { CareerView } from '../../components/CareerView';

export const metadata: Metadata = {
  title: 'Careers & Recruitment Circulars',
  description:
    'Academic faculty openings, administrative officer vacancies, and procurement tender circulars at Pabna University of Science and Technology.',
};

export default function CareerPage() {
  return <CareerView />;
}
