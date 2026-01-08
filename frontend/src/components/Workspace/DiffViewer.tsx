import React, { useState, useMemo } from "react";
import { diff, diffCleanupSemantic } from "diff-match-patch-es";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Eye, FileText, Plus, Minus, Edit3 } from "lucide-react";

// Diff operation types from diff-match-patch
const DIFF_DELETE = -1;
const DIFF_INSERT = 1;
const DIFF_EQUAL = 0;

interface DiffViewerProps {
  originalContent: string;
  generatedContent: string;
  isOpen: boolean;
  onClose: () => void;
  onAcceptNewLesson: () => void;
}

interface DiffStats {
  wordsAdded: number;
  wordsRemoved: number;
  wordsChanged: number;
  charactersAdded: number;
  charactersRemoved: number;
}

type ViewMode = "side-by-side" | "unified" | "preview";

export const DiffViewer: React.FC<DiffViewerProps> = ({
  originalContent,
  generatedContent,
  isOpen,
  onClose,
  onAcceptNewLesson,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>("side-by-side");

  // Calculate diff using diff-match-patch-es
  const { diffs, stats } = useMemo(() => {
    const diffs = diff(originalContent, generatedContent);
    diffCleanupSemantic(diffs);

    // Calculate statistics
    let wordsAdded = 0;
    let wordsRemoved = 0;
    let charactersAdded = 0;
    let charactersRemoved = 0;

    diffs.forEach(([operation, text]: [number, string]) => {
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      const charCount = text.length;

      if (operation === DIFF_INSERT) {
        wordsAdded += wordCount;
        charactersAdded += charCount;
      } else if (operation === DIFF_DELETE) {
        wordsRemoved += wordCount;
        charactersRemoved += charCount;
      }
    });

    const stats: DiffStats = {
      wordsAdded,
      wordsRemoved,
      wordsChanged: Math.min(wordsAdded, wordsRemoved),
      charactersAdded,
      charactersRemoved,
    };

    return { diffs, stats };
  }, [originalContent, generatedContent]);

  // Render diff content based on view mode
  const renderDiffContent = () => {
    if (viewMode === "preview") {
      return (
        <div className="bg-gray-50 border rounded-md h-full flex flex-col min-h-0">
          <div className="prose dark:prose-invert max-w-none p-4 overflow-y-auto flex-1">
            <div dangerouslySetInnerHTML={{ __html: generatedContent }} />
          </div>
        </div>
      );
    }

    if (viewMode === "unified") {
      return renderUnifiedDiff();
    }

    return renderSideBySideDiff();
  };

  // Render unified diff view
  const renderUnifiedDiff = () => {
    return (
      <div className="bg-gray-50 border rounded-md h-full flex flex-col min-h-0">
        <div className="font-mono text-sm p-4 overflow-y-auto flex-1">
          {diffs.map(([operation, text]: [number, string], index: number) => {
            if (operation === DIFF_EQUAL) {
              return (
                <span key={index} className="text-gray-700">
                  {text}
                </span>
              );
            } else if (operation === DIFF_DELETE) {
              return (
                <span
                  key={index}
                  className="inline-flex items-center px-1 bg-red-100 text-red-800 line-through"
                >
                  <Minus className="h-3 w-3 mr-1 opacity-60" />
                  {text}
                </span>
              );
            } else if (operation === DIFF_INSERT) {
              return (
                <span
                  key={index}
                  className="inline-flex items-center px-1 bg-green-100 text-green-800"
                >
                  <Plus className="h-3 w-3 mr-1 opacity-60" />
                  {text}
                </span>
              );
            }

            return null;
          })}
        </div>
      </div>
    );
  };

  // Render side-by-side diff view
  const renderSideBySideDiff = () => {
    const originalParts: React.ReactNode[] = [];
    const generatedParts: React.ReactNode[] = [];

    diffs.forEach(([operation, text]: [number, string], index: number) => {
      if (operation === DIFF_EQUAL) {
        originalParts.push(
          <span key={index} className="text-gray-700">
            {text}
          </span>
        );
        generatedParts.push(
          <span key={index} className="text-gray-700">
            {text}
          </span>
        );
      } else if (operation === DIFF_DELETE) {
        originalParts.push(
          <span
            key={index}
            className="inline-flex items-center px-1 bg-red-100 text-red-800"
          >
            <Minus className="h-3 w-3 mr-1 opacity-60" />
            {text}
          </span>
        );
      } else if (operation === DIFF_INSERT) {
        generatedParts.push(
          <span
            key={index}
            className="inline-flex items-center px-1 bg-green-100 text-green-800"
          >
            <Plus className="h-3 w-3 mr-1 opacity-60" />
            {text}
          </span>
        );
      }
    });

    return (
      <div className="grid grid-cols-2 gap-4 h-full">
        <div className="bg-red-50 border rounded-md flex flex-col min-h-0">
          <h4 className="font-medium text-red-800 p-4 pb-2 flex items-center flex-shrink-0">
            <FileText className="h-4 w-4 mr-2" />
            Original Content
          </h4>
          <div className="font-mono text-sm p-4 pt-2 overflow-y-auto flex-1">
            {originalParts}
          </div>
        </div>
        <div className="bg-green-50 border rounded-md flex flex-col min-h-0">
          <h4 className="font-medium text-green-800 p-4 pb-2 flex items-center flex-shrink-0">
            <FileText className="h-4 w-4 mr-2" />
            AI Generated Content
          </h4>
          <div className="font-mono text-sm p-4 pt-2 overflow-y-auto flex-1">
            {generatedParts}
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-7xl w-[95vw] h-[95vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4">
          <DialogTitle className="flex items-center">
            <Edit3 className="h-5 w-5 mr-2" />
            Content Comparison
          </DialogTitle>
          <DialogDescription>
            Review the differences between your original content and the
            AI-generated content. You can accept the new lesson or keep your
            original content.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex flex-col px-6 pb-4 min-h-0">
          {/* Statistics */}
          <div className="flex items-center gap-4 py-2 border-b flex-shrink-0">
            <Badge variant="outline" className="text-green-600">
              <Plus className="h-3 w-3 mr-1" />
              {stats.wordsAdded} words
            </Badge>
            <Badge variant="outline" className="text-red-600">
              <Minus className="h-3 w-3 mr-1" />
              {stats.wordsRemoved} words
            </Badge>
            <Badge variant="outline" className="text-blue-600">
              <Edit3 className="h-3 w-3 mr-1" />
              {stats.charactersAdded + stats.charactersRemoved} chars changed
            </Badge>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2 py-4 flex-shrink-0">
            <span className="text-sm font-medium">View:</span>
            <Button
              variant={viewMode === "side-by-side" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("side-by-side")}
            >
              Side by Side
            </Button>
            <Button
              variant={viewMode === "unified" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("unified")}
            >
              Unified
            </Button>
            <Button
              variant={viewMode === "preview" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("preview")}
            >
              <Eye className="h-4 w-4 mr-1" />
              Preview
            </Button>
          </div>

          {/* Diff Content */}
          <div className="flex-1 min-h-0">{renderDiffContent()}</div>
        </div>

        {/* Actions */}
        <DialogFooter className="flex flex-col sm:flex-row gap-2 flex-shrink-0 px-6 pb-6">
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={onClose}>
              Keep Original
            </Button>
            <Button onClick={onAcceptNewLesson}>Accept New Lesson</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
