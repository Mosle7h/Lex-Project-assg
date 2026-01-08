import { Skeleton } from "./skeleton";
import { cn } from "@/lib/utils";

interface ProjectCardSkeletonProps {
  className?: string;
}

export function ProjectCardSkeleton({ className }: ProjectCardSkeletonProps) {
  return (
    <div
      className={cn(
        "bg-white rounded-lg shadow-sm border border-gray-200 p-6",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Project title skeleton */}
          <Skeleton className="h-6 w-3/4 mb-2" />

          {/* Created date skeleton */}
          <div className="space-y-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-36" />
            {/* Optional third line for function projects */}
            <Skeleton className="h-4 w-28" />
          </div>
        </div>

        <div className="text-right">
          {/* Badge skeleton */}
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}

interface ProjectListSkeletonProps {
  count?: number;
  className?: string;
}

export function ProjectListSkeleton({
  count = 6,
  className,
}: ProjectListSkeletonProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
        className
      )}
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProjectCardSkeleton key={index} />
      ))}
    </div>
  );
}
