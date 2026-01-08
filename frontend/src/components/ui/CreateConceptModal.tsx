import React, { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ConceptGroupRead } from "@/types/api";

interface CreateConceptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    subtitle: string | null;
    short_description: string | null;
    prompt_context: string;
    groupId: string | null;
  }) => Promise<void>;
  groups: ConceptGroupRead[];
  isLoading?: boolean;
  initialGroupId?: string | "ungrouped" | null;
}

export const CreateConceptModal: React.FC<CreateConceptModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  groups,
  isLoading = false,
  initialGroupId = null,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    subtitle: null,
    short_description: null,
    prompt_context: "",
    groupId: initialGroupId,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (isOpen) {
      setFormData({
        name: "",
        subtitle: null,
        short_description: null,
        prompt_context: "",
        groupId: initialGroupId === "ungrouped" ? null : initialGroupId,
      });
      setErrors({});
    }
  }, [isOpen, initialGroupId]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Concept name is required";
    } else if (formData.name.trim().length < 3) {
      newErrors.name = "Concept name must be at least 3 characters";
    }

    if (!formData.prompt_context.trim()) {
      newErrors.prompt_context = "Lesson prompt is required";
    } else if (formData.prompt_context.trim().length < 10) {
      newErrors.prompt_context = "Lesson prompt must be at least 10 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit({
        name: formData.name.trim(),
        subtitle: formData.subtitle,
        short_description: formData.short_description,
        prompt_context: formData.prompt_context.trim(),
        groupId: formData.groupId || null,
      });
      onClose();
    } catch (error) {
      // Error handling is done in the parent component
      console.error("Failed to create concept:", error);
    }
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Concept
          </DialogTitle>
          <DialogDescription>
            Create a new learning concept with a name, description, and initial
            lesson content.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Concept Name */}
          <div className="space-y-2">
            <Label htmlFor="concept-name">
              Concept Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="concept-name"
              placeholder="Enter concept name..."
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              className={errors.name ? "border-red-500" : ""}
              disabled={isLoading}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Subtitle */}
          <div className="space-y-2">
            <Label htmlFor="concept-subtitle">Subtitle</Label>
            <Input
              id="concept-subtitle"
              placeholder="Enter subtitle (optional)..."
              value={formData.subtitle || ""}
              onChange={(e) => handleInputChange("subtitle", e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Short Description */}
          <div className="space-y-2">
            <Label htmlFor="concept-short_description">Short Description</Label>
            <Textarea
              id="concept-short_description"
              placeholder="Enter a short description (optional)..."
              value={formData.short_description || ""}
              onChange={(e) =>
                handleInputChange("short_description", e.target.value)
              }
              rows={2}
              disabled={isLoading}
            />
          </div>

          {/* Group Selection */}
          <div className="space-y-2">
            <Label htmlFor="concept-group">Concept Group</Label>
            <Select
              value={formData.groupId || ""}
              onValueChange={(value) =>
                handleInputChange("groupId", value === "" ? "" : value)
              }
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a group (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null!}>No Group (Ungrouped)</SelectItem>
                {groups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="concept-prompt_context">
              Lesson Prompt <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="concept-prompt_context"
              placeholder="Enter a brief prompt of this concept..."
              value={formData.prompt_context}
              onChange={(e) =>
                handleInputChange("prompt_context", e.target.value)
              }
              className={errors.prompt_context ? "border-red-500" : ""}
              rows={3}
              disabled={isLoading}
            />
            {errors.prompt_context && (
              <p className="text-sm text-red-500">{errors.prompt_context}</p>
            )}
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Concept
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
