import { Skeleton } from "@/components/ui/Skeleton";

export default function CourseLoading() {
  return (
    <div className="min-h-screen bg-canvas p-6 max-w-[1440px] mx-auto space-y-5">
      <Skeleton className="h-14 w-full rounded-md" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Skeleton className="lg:col-span-8 h-[60vh] rounded-md" />
        <Skeleton className="lg:col-span-4 h-[60vh] rounded-md" />
      </div>
    </div>
  );
}
