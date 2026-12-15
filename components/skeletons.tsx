import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <div className="px-3 pt-3 sm:px-4">
        <Skeleton className="mx-auto h-14 max-w-4xl rounded-2xl sm:h-16" />
      </div>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3 pt-4 pb-28 sm:gap-6 sm:px-4 sm:pt-6 md:pb-10">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="col-span-2 h-20 rounded-2xl sm:col-span-1 sm:h-24" />
        </div>
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    </div>
  );
}

export function LogsSkeleton() {
  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <div className="px-3 pt-3 sm:px-4">
        <Skeleton className="mx-auto h-14 max-w-4xl rounded-2xl sm:h-16" />
      </div>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3 pt-4 pb-28 sm:gap-6 sm:px-4 sm:pt-6 md:pb-10">
        <div className="space-y-2 px-1">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="app-canvas flex min-h-dvh flex-col">
      <div className="px-3 pt-3 sm:px-4">
        <Skeleton className="mx-auto h-14 max-w-4xl rounded-2xl sm:h-16" />
      </div>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3 pt-4 pb-28 sm:gap-6 sm:px-4 sm:pt-6 md:pb-10">
        <div className="space-y-2 px-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-72 w-full rounded-3xl" />
      </div>
    </div>
  );
}
