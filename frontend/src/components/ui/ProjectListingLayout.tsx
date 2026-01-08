import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useState } from "react";
import { ProjectListSkeleton } from "@/components/ui/ProjectCardSkeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { CreateConceptProjectModal } from "@/components/ui/CreateConceptProjectModal";
import { CreateFunctionProjectModal } from "@/components/ui/CreateFunctionProjectModal";
import { CreatePhraseProjectModal } from "@/components/ui/CreatePhraseProjectModal";
import { CreateSentenceProjectModal } from "@/components/ui/CreateSentenceProjectModal";

interface ProjectListingLayoutProps {
  title: string;
  projectType: "concept" | "function" | "phrase" | "sentence";
  isLoading: boolean;
  error: Error | null;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onRetry: () => void;
  isRetrying: boolean;
  hasProjects: boolean;
  children: ReactNode;
}

const themeConfig = {
  concept: {
    primaryColor: "bg-blue-600 hover:bg-blue-700",
    focusColor: "focus:ring-blue-500",
    badgeColor: "bg-blue-100 text-blue-800",
  },
  function: {
    primaryColor: "bg-green-600 hover:bg-green-700",
    focusColor: "focus:ring-green-500",
    badgeColor: "bg-green-100 text-green-800",
  },
  phrase: {
    primaryColor: "bg-purple-600 hover:bg-purple-700",
    focusColor: "focus:ring-purple-500",
    badgeColor: "bg-purple-100 text-purple-800",
  },
  sentence: {
    primaryColor: "bg-amber-600 hover:bg-amber-700",
    focusColor: "focus:ring-amber-500",
    badgeColor: "bg-amber-100 text-amber-800",
  },
};

export function ProjectListingLayout({
  title,
  projectType,
  isLoading,
  error,
  searchTerm,
  onSearchChange,
  onRetry,
  isRetrying,
  hasProjects,
  children,
}: ProjectListingLayoutProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const theme = themeConfig[projectType];

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex justify-between items-center py-6">
              <div className="flex items-center space-x-4">
                <Link
                  to="/"
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  ← Back to Home
                </Link>
                <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              </div>
            </div>
          </div>
        </div>

        {/* Error Content */}
        <div className="max-w-7xl mx-auto px-4">
          <ErrorState error={error} onRetry={onRetry} isRetrying={isRetrying} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <Link
                to="/"
                className="text-gray-500 hover:text-gray-700 text-sm"
              >
                ← Back to Home
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className={`${theme.primaryColor} text-white px-4 py-2 rounded-md text-sm font-medium`}
            >
              Create New Project
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Search Bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className={`w-full max-w-md px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 ${theme.focusColor}`}
          />
        </div>

        {/* Projects Grid */}
        {isLoading ? (
          <ProjectListSkeleton count={6} />
        ) : !hasProjects ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg mb-4">
              {searchTerm
                ? "No projects match your search."
                : `No ${projectType} projects found.`}
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className={`${theme.primaryColor} text-white px-6 py-3 rounded-md font-medium`}
            >
              Create Your First Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {children}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {projectType === "concept" ? (
        <CreateConceptProjectModal
          open={isCreateModalOpen}
          onOpenChange={setIsCreateModalOpen}
        />
      ) : projectType === "phrase" ? (
        <CreatePhraseProjectModal
          open={isCreateModalOpen}
          onOpenChange={setIsCreateModalOpen}
        />
      ) : projectType === "function" ? (
        <CreateFunctionProjectModal
          open={isCreateModalOpen}
          onOpenChange={setIsCreateModalOpen}
        />
      ) : (
        <CreateSentenceProjectModal
          open={isCreateModalOpen}
          onOpenChange={setIsCreateModalOpen}
        />
      )}
    </div>
  );
}
