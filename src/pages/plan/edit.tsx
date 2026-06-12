import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function PlanEditNew() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/plan/edit/new');
  }, [router]);

  return null;
}
