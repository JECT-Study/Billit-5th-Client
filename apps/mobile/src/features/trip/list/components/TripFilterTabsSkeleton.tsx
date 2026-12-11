import { Skeleton } from '@/shared/ui/Skeleton';

// 탭바 자리 (TripFilterTabs와 같은 높이 40: 바깥 py-6 + 항목 py-6 + caption-1 16)
export function TripFilterTabsSkeleton() {
  return <Skeleton className="rounded-12 h-[40px] w-full" />;
}
