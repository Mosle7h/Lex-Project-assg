import { useLanguageFunctionVersions } from "@/hooks/languageFunctions";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { Clock, History, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FunctionVersionRead } from "@/types/api";

interface FunctionVersionHistorySidebarProps {
  functionId: string;
  onClose: () => void;
  onSelectVersion: (version: FunctionVersionRead) => void;
  onRestoreVersion?: (version: FunctionVersionRead) => void;
  selectedVersionId?: number;
}

export function FunctionVersionHistorySidebar({
  functionId,
  onClose,
  onSelectVersion,
  selectedVersionId,
}: FunctionVersionHistorySidebarProps) {
  const {
    data: versionsResult,
    isLoading,
    error,
  } = useLanguageFunctionVersions(functionId);

  const versions = versionsResult?.data || [];

  // Sort versions by created_at in descending order (newest first)
  const sortedVersions = [...versions].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Auto-select latest version when sidebar opens or versions update
  useEffect(() => {
    if (versions.length > 0 && selectedVersionId === undefined) {
      const latestVersion = sortedVersions[0];
      if (latestVersion) {
        onSelectVersion(latestVersion);
      }
    }
  }, [versions.length, selectedVersionId, onSelectVersion, sortedVersions]);

  const formatDate = (dateString: string) => {
    // Ensure the timestamp is treated as UTC
    const date = new Date(
      dateString.endsWith("Z") ? dateString : `${dateString}Z`
    );

    // Format date with both date and time (hh:mm:ss)
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false, // Use 24-hour format
    });
  };

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-white border-l border-gray-200 shadow-lg z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <History />
          <h2
            className="text-lg font-semibold cursor-help text-gray-900"
            title="View and restore previous versions of this function. Click on a version to preview it, and use the Restore button to make it the current version."
          >
            Version History
          </h2>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-8 w-8 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {isLoading && (
          <div className="flex items-center justify-center p-8">
            <LoadingSpinner />
          </div>
        )}

        {error && (
          <div className="p-4">
            <ErrorState
              error={error}
              title="Failed to load version history"
              onRetry={() => window.location.reload()}
            />
          </div>
        )}

        {!isLoading && !error && versions.length === 0 && (
          <div className="flex items-center justify-center p-8 text-gray-500">
            <div className="text-center">
              <Clock className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <p>No version history available</p>
            </div>
          </div>
        )}

        {!isLoading && !error && versions.length > 0 && (
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full">
              <div className="px-3 py-4 space-y-2">
                {sortedVersions.map((version: FunctionVersionRead) => (
                  <div key={version.version_id}>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full h-auto p-3 justify-start text-left hover:bg-gray-50",
                        selectedVersionId === version.version_id &&
                          "bg-blue-50 border border-blue-200"
                      )}
                      onClick={() => onSelectVersion?.(version)}
                    >
                      <div className="flex flex-col items-start w-full">
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="text-sm font-medium text-gray-900">
                            Version {version.version_id}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDate(version.created_at)}
                          </span>
                        </div>
                        {version.name && (
                          <div className="text-xs text-gray-600 line-clamp-2 w-full text-left">
                            {version.name}
                          </div>
                        )}
                        {version.description && (
                          <div className="text-xs text-gray-500 line-clamp-1 w-full text-left mt-1">
                            {version.description.substring(0, 40)}
                            {version.description.length > 40 && "..."}
                          </div>
                        )}
                      </div>
                    </Button>
                    <Separator className="my-1" />
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  );
}
