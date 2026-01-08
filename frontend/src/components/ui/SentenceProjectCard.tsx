import React from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getProjectTypeConfig, layoutPatterns } from "@/lib/design-system";
import { Calendar, ExternalLink, FileText, Settings } from "lucide-react";
import { useState } from "react";
import { EditSentenceProjectModal } from "@/components/ui/EditSentenceProjectModal";

export interface SentenceProjectCardProps {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  className?: string;
  showActions?: boolean;
}

export const SentenceProjectCard: React.FC<SentenceProjectCardProps> = ({
  id,
  name,
  created_at,
  updated_at,
  className,
  showActions = true,
}) => {
  const typeConfig = getProjectTypeConfig("sentence");
  const [isEditOpen, setIsEditOpen] = useState(false);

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
        </div>
        <Badge
          variant="outline"
          className={cn("ml-2", layoutPatterns.inline.sm, typeConfig.badge)}
        >
          Sentence Project
        </Badge>
      </CardHeader>

      <CardContent className={cn("space-y-3")}>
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

        {showActions && (
          <div
            className={cn(
              layoutPatterns.between,
              "pt-2 border-t border-border"
            )}
          >
            <div />
            <div className={layoutPatterns.inline.sm}>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={(e) => {
                  e.preventDefault();
                  setIsEditOpen(true);
                }}
              >
                <Settings className="h-3 w-3 mr-1" />
                Edit
              </Button>
              <Link
                to="/sentence-projects/$projectId"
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
      <EditSentenceProjectModal
        projectId={id}
        projectName={name}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
      />
    </Card>
  );
};
