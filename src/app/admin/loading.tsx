import { Skeleton } from "@/components/ui/Skeleton";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-canvas p-6 max-w-[1440px] mx-auto space-y-5">
      <Skeleton className="h-14 w-full rounded-md" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Skeleton className="hidden lg:block lg:col-span-3 h-80 rounded-md" />
        <div className="lg:col-span-9 space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-24 rounded-md" />
            <Skeleton className="h-24 rounded-md" />
            <Skeleton className="h-24 rounded-md" />
            <Skeleton className="h-24 rounded-md" />
          </div>
          <Skeleton className="h-72 rounded-md" />
        </div>
      </div>
    </div>
  );
}
