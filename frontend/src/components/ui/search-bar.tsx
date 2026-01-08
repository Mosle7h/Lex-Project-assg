import React, { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";

export interface SearchBarProps {
  value?: string;
  placeholder?: string;
  onSearch: (value: string) => void;
  onClear?: () => void;
  debounceMs?: number;
  disabled?: boolean;
  className?: string;
  showClearButton?: boolean;
  size?: "sm" | "md" | "lg";
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value = "",
  placeholder = "Search...",
  onSearch,
  onClear,
  debounceMs = 300,
  disabled = false,
  className,
  showClearButton = true,
  size = "md",
}) => {
  const [inputValue, setInputValue] = useState(value);
  const [isTyping, setIsTyping] = useState(false);

  // Update internal state when external value changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Debounced search function
  const debouncedSearch = useCallback(
    (() => {
      let timeoutId: number;
      return (searchValue: string) => {
        clearTimeout(timeoutId);
        setIsTyping(true);
        timeoutId = setTimeout(() => {
          onSearch(searchValue);
          setIsTyping(false);
        }, debounceMs);
      };
    })(),
    [onSearch, debounceMs]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    debouncedSearch(newValue);
  };

  const handleClear = () => {
    setInputValue("");
    setIsTyping(false);
    onSearch("");
    if (onClear) {
      onClear();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSearch(inputValue);
      setIsTyping(false);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      handleClear();
    }
  };

  const sizeClasses = {
    sm: "h-8 text-sm",
    md: "h-10 text-sm",
    lg: "h-12 text-base",
  };

  const iconSizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };

  return (
    <div className={cn("relative flex items-center", className)}>
      {/* Search Icon */}
      <div className="absolute left-3 z-10 flex items-center">
        <Search
          className={cn(
            iconSizes[size],
            isTyping ? "text-blue-500" : "text-gray-400",
            "transition-colors duration-200"
          )}
        />
      </div>

      {/* Input Field */}
      <Input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          sizeClasses[size],
          "pl-10", // Space for search icon
          showClearButton && inputValue ? "pr-10" : "pr-4", // Space for clear button
          "transition-all duration-200",
          "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        aria-label={placeholder}
        role="searchbox"
        aria-expanded={false}
        aria-autocomplete="list"
      />

      {/* Clear Button */}
      {showClearButton && inputValue && !disabled && (
        <div className="absolute right-3 z-10">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className={cn(
              "h-6 w-6 p-0 hover:bg-gray-100 transition-colors duration-200",
              "focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
            )}
            aria-label="Clear search"
          >
            <X
              className={cn(
                iconSizes[size],
                "text-gray-400 hover:text-gray-600"
              )}
            />
          </Button>
        </div>
      )}

      {/* Loading indicator */}
      {isTyping && (
        <div className="absolute right-3 z-10">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent" />
        </div>
      )}
    </div>
  );
};
