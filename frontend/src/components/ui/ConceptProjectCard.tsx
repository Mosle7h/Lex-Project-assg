import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EditConceptProjectModal } from "@/components/ui";
import { cn } from "@/lib/utils";
import { getProjectTypeConfig, layoutPatterns } from "@/lib/design-system";
import { Calendar, ExternalLink, Settings, FileText } from "lucide-react";

export interface ConceptProjectCardProps {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  system_prompt?: string | null;
  className?: string;
  showActions?: boolean;
}

export const ConceptProjectCard: React.FC<ConceptProjectCardProps> = ({
  id,
  name,
  description,
  created_at,
  updated_at,
  system_prompt,
  className,
  showActions = true,
}) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const typeConfig = getProjectTypeConfig("concept");

  return (
    <Card
      className={cn(
        "group transition-all duration-200 hover:shadow-md",
        typeConfig.hover,
        typeConfig.card,
        className
      )}
    >
      <CardHeader className={cn(layoutPatterns.between, "space-y-0", "pb-3")}>
        <div className="flex-1 space-y-1">
          <div className={layoutPatterns.inline.sm}>
            <span className={typeConfig.icon}>
              <FileText className="h-4 w-4" />
            </span>
            <h3
              className={cn(
                "font-semibold text-foreground transition-colors",
                "text-heading-2"
              )}
            >
              {name}
            </h3>
          </div>
          {description && (
            <p className="text-body text-muted-foreground line-clamp-2">
              {description}
            </p>
          )}
        </div>
        <Badge
          variant="outline"
          className={cn("ml-2", layoutPatterns.inline.sm, typeConfig.badge)}
        >
          {typeConfig.label}
        </Badge>
      </CardHeader>

      <CardContent className={cn("space-y-3")}>
        {/* Project metadata */}
        <div className={cn("grid gap-2", "grid-cols-2")}>
          <div
            className={cn(
              layoutPatterns.inline.sm,
              "text-caption text-muted-foreground"
            )}
          >
            <Calendar className="h-3 w-3" />
            <span>Created: {new Date(created_at).toLocaleDateString()}</span>
          </div>
          <div
            className={cn(
              layoutPatterns.inline.sm,
              "text-caption text-muted-foreground"
            )}
          >
            <Calendar className="h-3 w-3" />
            <span>Updated: {new Date(updated_at).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Actions row */}
        {showActions && (
          <div
            className={cn(
              layoutPatterns.between,
              "pt-2 border-t border-border"
            )}
          >
            {/* Empty left side for consistent spacing */}
            <div />
            {/* Buttons on the right */}
            <div className={layoutPatterns.inline.sm}>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={(e) => {
                  e.preventDefault();
                  setIsEditModalOpen(true);
                }}
              >
                <Settings className="h-3 w-3 mr-1" />
                Edit
              </Button>

              <Link
                to="/concept-projects/$projectId"
                params={{ projectId: id }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Open
                </Button>
              </Link>
            </div>
          </div>
        )}
      </CardContent>

      <EditConceptProjectModal
        projectId={id}
        projectName={name}
        system_prompt={system_prompt}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
      />
    </Card>
  );
};
