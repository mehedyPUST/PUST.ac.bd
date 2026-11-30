'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { PortalRecordsSkeleton } from '../../components/PustSkeletons';

function PortalRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const target = query ? `/dashboard?${query}` : '/dashboard';

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-4">
      <PortalRecordsSkeleton rows={3} />
      <p className="text-center text-xs text-[var(--app-text-muted)]">
        Redirecting to{' '}
        <Link href={target} className="font-semibold text-[var(--app-accent-text)] hover:underline">
          Digital Campus Dashboard
        </Link>
        …
      </p>
    </div>
  );
}

export default function LegacyPortalRedirectPage() {
  return (
    <main className="portal-shell portal-canvas flex-1 flex flex-col bg-[var(--app-bg)]">
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
            <PortalRecordsSkeleton rows={3} />
          </div>
        }
      >
        <PortalRedirectContent />
      </Suspense>
    </main>
  );
}
