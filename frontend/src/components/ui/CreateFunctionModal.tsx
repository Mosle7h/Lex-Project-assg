import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, Plus } from "lucide-react";
import { useForm } from "@tanstack/react-form";
import { z } from "zod";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { Button } from "./button";
import { Label } from "./label";

interface CreateFunctionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: FunctionFormData) => Promise<void>;
  isLoading?: boolean;
}

const functionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
});

export type FunctionFormData = z.infer<typeof functionSchema>;

export const CreateFunctionModal: React.FC<CreateFunctionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const form = useForm({
    defaultValues: {
      name: "",
      description: "",
    },
    validators: {
      onSubmit: functionSchema,
    },
    onSubmit: async (values) => {
      try {
        await onSubmit(values.value);
        form.reset();
      } catch (error) {
        console.error("Failed to create function:", error);
      }
    },
  });

  const handleClose = () => {
    if (!form.state.isSubmitting) {
      onClose();
      form.reset();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Function
          </DialogTitle>
          <DialogDescription>
            Create a new function with a name, description, and prompt.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="name">
            Function Name <span className="text-red-500">*</span>
          </Label>
          <form.Field
            name="name"
            children={(field) => (
              <>
                <Input
                  id="name"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder={`Enter function name...`}
                  className={
                    field.state.meta.errorMap["onSubmit"]
                      ? "border-red-500"
                      : ""
                  }
                  disabled={isLoading}
                />
                {field.state.meta.errorMap["onSubmit"] ? (
                  <p className="text-sm text-red-500">
                    {field.state.meta.errorMap["onSubmit"][0].message}
                  </p>
                ) : null}
              </>
            )}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">
            Description <span className="text-red-500">*</span>
          </Label>
          <form.Field
            name="description"
            children={(field) => (
              <>
                <Textarea
                  id="description"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder={`Enter function description...`}
                  className={
                    field.state.meta.errorMap["onSubmit"]
                      ? "border-red-500"
                      : ""
                  }
                  disabled={isLoading}
                />
                {field.state.meta.errorMap["onSubmit"] ? (
                  <p className="text-sm text-red-500">
                    {field.state.meta.errorMap["onSubmit"][0].message}
                  </p>
                ) : null}
              </>
            )}
          />
        </div>

        <DialogFooter>
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
              <>
                <Button
                  variant="outline"
                  onClick={handleClose}
                  disabled={!canSubmit || isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                  onClick={() => form.handleSubmit()}
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4 mr-2" />
                  )}
                  Create Function
                </Button>
              </>
            )}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
