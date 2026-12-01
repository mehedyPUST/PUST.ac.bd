import type { Metadata } from 'next';
import { PublicRouteView } from '../../components/PublicRouteView';

export const metadata: Metadata = {
  title: 'Campus News, Events & Media Archive',
  description:
    'Convocations, national seminars, festivals, and campus life photography and video archive at Pabna University of Science and Technology.',
};

export default function GalleryPage() {
  return <PublicRouteView />;
}
