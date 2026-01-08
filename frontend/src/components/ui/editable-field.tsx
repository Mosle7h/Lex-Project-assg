import React, { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useForm } from "@tanstack/react-form";

interface EditableFieldProps {
  type: "input" | "textarea";
  nullable?: boolean;
  value: string;
  placeholder?: string;
  onValueChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  isReadOnly?: boolean;
  element?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "span" | "div";
}

export const EditableField: React.FC<EditableFieldProps> = ({
  type,
  nullable = false,
  value,
  placeholder,
  onValueChange,
  className,
  disabled = false,
  isReadOnly = false,
  element = "h1",
}) => {
  const form = useForm({
    defaultValues: {
      value: value,
    },
  });

  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleClick = () => {
    if (!isReadOnly && !disabled) {
      setIsEditing(true);
    }
  };

  const handleBlur = () => {
    if (!nullable && !form.state.values.value.trim()) {
      form.setFieldValue("value", `Untitled ${placeholder || "Field"}`);
    }
    setIsEditing(false);
  };

  const handleFocus = () => {
    if (form.state.values.value === `Untitled ${placeholder || "Field"}`)
      form.setFieldValue("value", "");
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (e.key === "Enter") {
      handleBlur();
    }
  };

  if (isEditing) {
    return (
      <form.Field
        name="value"
        children={(field) =>
          type === "input" ? (
            <input
              ref={inputRef as React.RefObject<HTMLInputElement>}
              value={field.state.value}
              onChange={(e) => {
                field.handleChange(e.target.value);
                onValueChange(
                  e.target.value ||
                    (!nullable ? `Untitled ${placeholder || "Field"}` : "")
                );
              }}
              onBlur={handleBlur}
              onFocus={handleFocus}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              className={className}
              placeholder={nullable ? placeholder : ""}
            />
          ) : (
            <textarea
              ref={inputRef as React.RefObject<HTMLTextAreaElement>}
              value={field.state.value}
              onChange={(e) => {
                field.handleChange(e.target.value);
                onValueChange(e.target.value);
              }}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              className={className}
              rows={2}
              placeholder={`Enter ${placeholder}...`}
            />
          )
        }
      />
    );
  }

  const elementProps = {
    className: cn(className),
    onClick: handleClick,
  };

  // Render read-only value directly from prop
  if (isReadOnly) {
    form.setFieldValue("value", value);
  }

  if (nullable) {
    return (
      <p
        onClick={isReadOnly ? undefined : handleClick}
        className="text-sm text-gray-600 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded min-h-[2.5rem] flex items-center border border-transparent hover:border-gray-200 transition-colors"
      >
        {form.state.values.value || "Click to add " + placeholder + "..."}
      </p>
    );
  }

  switch (element) {
    case "h1":
      return <h1 {...elementProps}>{form.state.values.value}</h1>;
    case "h2":
      return <h2 {...elementProps}>{form.state.values.value}</h2>;
    case "h3":
      return <h3 {...elementProps}>{form.state.values.value}</h3>;
    case "h4":
      return <h4 {...elementProps}>{form.state.values.value}</h4>;
    case "h5":
      return <h5 {...elementProps}>{form.state.values.value}</h5>;
    case "h6":
      return <h6 {...elementProps}>{form.state.values.value}</h6>;
    case "span":
      return <span {...elementProps}>{form.state.values.value}</span>;
    case "div":
      return <div {...elementProps}>{form.state.values.value}</div>;
    default:
      return <h1 {...elementProps}>{form.state.values.value}</h1>;
  }
};
