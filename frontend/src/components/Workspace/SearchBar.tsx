import React, { useState, useEffect, useCallback } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  placeholder?: string;
  onSearchChange: (searchTerm: string) => void;
  debounceMs?: number;
  className?: string;
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = "Search concepts...",
  onSearchChange,
  debounceMs = 300,
  className,
  autoFocus = false,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");

  // Debounce the search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTerm(searchTerm);
    }, debounceMs);

    return () => {
      clearTimeout(timer);
    };
  }, [searchTerm, debounceMs]);

  // Call the search handler when debounced term changes
  useEffect(() => {
    onSearchChange(debouncedTerm);
  }, [debouncedTerm, onSearchChange]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleClear = useCallback(() => {
    setSearchTerm("");
    setDebouncedTerm("");
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Clear search on Escape key
    if (e.key === "Escape") {
      handleClear();
      e.currentTarget.blur();
    }
  };

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        {/* Search Icon */}
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />

        {/* Search Input */}
        <Input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className={cn(
            "pl-10 pr-10", // Space for icons
            "focus-visible:ring-blue-500/20 focus-visible:border-blue-500",
            searchTerm && "pr-10" // Ensure space for clear button when active
          )}
          aria-label="Search concepts"
        />

        {/* Clear Button */}
        {searchTerm && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClear}
            className={cn(
              "absolute right-1 top-1/2 transform -translate-y-1/2",
              "h-7 w-7 text-muted-foreground hover:text-foreground",
              "hover:bg-muted/50 rounded-sm"
            )}
            aria-label="Clear search"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Search Status */}
      {debouncedTerm && (
        <div
          className={cn(
            "mt-2 text-xs text-muted-foreground",
            designTokens.typography.caption
          )}
        >
          Searching for "{debouncedTerm}"...
        </div>
      )}
    </div>
  );
};
