import type { Metadata, Viewport } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { PustShell, type PustInitialData } from '../components/PustContext';
import { pustRepo } from '../../server/db';
import 'react-loading-skeleton/dist/skeleton.css';
import './globals.css';

export const dynamic = 'force-dynamic';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0E3B43',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const APP_ORIGIN = (() => {
  const candidate =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://pust.ac.bd';
  try {
    return new URL(candidate);
  } catch {
    return new URL('https://pust.ac.bd');
  }
})();

export const metadata: Metadata = {
  metadataBase: APP_ORIGIN,
  title: {
    default: 'Pabna University of Science and Technology (PUST)',
    template: '%s · PUST',
  },
  description:
    'Modern academic and institutional portal for Pabna University of Science and Technology (PUST), Rajapur, Pabna, featuring 5 faculties, 21 departments, notices, research showcase, admissions, and JWT cookie-based portal.',
  keywords: [
    'Pabna University of Science and Technology',
    'PUST',
    'PUST Bangladesh',
    'Rajapur Pabna University',
    'Public University Bangladesh',
    'PUST Admissions',
    'PUST Digital Campus',
    'Engineering University Bangladesh',
  ],
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PUST',
  },
  openGraph: {
    title: 'Pabna University of Science and Technology (PUST)',
    description:
      'Official academic portal and digital campus for Pabna University of Science and Technology (PUST), Rajapur, Pabna, featuring 5 faculties, 21 departments, notices, research, and document verification.',
    url: '/',
    siteName: 'Pabna University of Science and Technology',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/src/assets/images/pust_campus_hero_1795431408503.jpg',
        width: 1200,
        height: 675,
        alt: 'Pabna University of Science and Technology Rajapur Campus',
      },
      {
        url: '/assets/pust-logo.png',
        width: 512,
        height: 512,
        alt: 'PUST Official University Crest',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pabna University of Science and Technology (PUST)',
    description:
      'Official academic portal, digital campus services, research output, and notices for PUST, Rajapur, Pabna.',
    images: ['/src/assets/images/pust_campus_hero_1795431408503.jpg'],
  },
  icons: {
    icon: [
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

async function loadInitialPublicData(): Promise<PustInitialData | undefined> {
  try {
    await pustRepo.init();
    const [
      profile,
      aboutSections,
      vcProfiles,
      rawGalleryItems,
      bannerSlides,
      departments,
      publications,
      notices,
    ] = await Promise.all([
      pustRepo.getUniversityProfile(),
      pustRepo.listAboutSections(),
      pustRepo.listViceChancellors(),
      pustRepo.listGalleryItems(),
      pustRepo.listBannerSlides(),
      pustRepo.listDepartments(),
      pustRepo.listPublications(),
      pustRepo.listNotices({ isAuthenticated: false }),
    ]);

    const departmentSummaries = departments.map((dept) => ({
      id: dept.id,
      code: dept.code,
      officialCode: dept.officialCode,
      name: dept.name,
      faculty: dept.faculty,
      established: dept.established,
      degrees: dept.degrees,
      intakeSeats: dept.intakeSeats,
      facultyCount: dept.facultyCount,
      building: dept.building,
      chairmanName: dept.chairmanName,
      contactPhone: dept.contactPhone,
      contactEmail: dept.contactEmail,
      summary: dept.summary,
      researchFocus: dept.researchFocus,
      laboratories: dept.laboratories,
      researchTotal: dept.researchTotal,
    }));

    return {
      profile,
      aboutSections,
      vcProfiles,
      galleryItems: rawGalleryItems.filter((g) => (g.visibility || 'public') === 'public'),
      bannerSlides,
      departments: departmentSummaries,
      publications,
      notices,
    };
  } catch {
    return undefined;
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const initialData = await loadInitialPublicData();
  const profile = initialData?.profile;
  const primaryContact = profile?.footerConfig?.contacts?.[0];
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollegeOrUniversity',
    name: 'Pabna University of Science and Technology',
    alternateName: 'PUST',
    url: APP_ORIGIN.toString(),
    logo: `${APP_ORIGIN.origin}/assets/pust-logo.png`,
    image: `${APP_ORIGIN.origin}/src/assets/images/pust_campus_hero_1795431408503.jpg`,
    foundingDate: '2001-07-15',
    description:
      profile?.heroSubtitle ||
      'Public science and technology university in Rajapur, Pabna, Bangladesh, offering undergraduate and postgraduate education across 5 faculties and 21 departments.',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Rajapur Campus, Dhaka–Pabna Highway',
      addressLocality: 'Pabna',
      postalCode: '6600',
      addressCountry: 'BD',
    },
    ...(primaryContact?.email ? { email: primaryContact.email } : {}),
    ...(primaryContact?.phone ? { telephone: primaryContact.phone } : {}),
  };

  return (
    <html
      lang="en"
      data-theme="standard"
      suppressHydrationWarning
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('pust-theme');if(t!=='basic'&&t!=='standard'&&t!=='dark')t='standard';var d=document.documentElement;d.dataset.theme=t;d.classList.toggle('dark',t==='dark');d.style.colorScheme=t==='dark'?'dark':'light';}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      </head>
      <body className="bg-[var(--app-bg)] text-[var(--app-text)] antialiased transition-colors duration-150">
        <PustShell initialData={initialData}>{children}</PustShell>
      </body>
    </html>
  );
}
