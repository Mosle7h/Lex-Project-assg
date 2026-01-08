import React, { useState, useMemo } from "react";
import { Flag } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SentenceListItem } from "@/types/api";

// Predefined flags in order of preference
const PREDEFINED_FLAGS = ["IN PROGRESS", "CHECK", "DONE"];
const PREDEFINED_FLAG_ORDER = ["IN PROGRESS", "CHECK", "DONE"];

// FlagFilterDropdown component moved outside
const SentenceFlagFilterDropdown: React.FC<{
  value: string | null;
  onChange: (v: string | null) => void;
  sentences: SentenceListItem[];
  allFlags: { id: string; name: string }[];
}> = ({ value, onChange, sentences, allFlags }) => {
  const [search, setSearch] = useState("");
  // Use allFlags for dropdown options
  const flags = allFlags;
  // Sort flags: predefined first in order, then custom alphabetically
  const sortedFlags = useMemo(() => {
    return [...flags].sort((a, b) => {
      const aIsDefault = PREDEFINED_FLAGS.includes(a.name);
      const bIsDefault = PREDEFINED_FLAGS.includes(b.name);
      if (aIsDefault && bIsDefault) {
        const aIndex = PREDEFINED_FLAG_ORDER.indexOf(a.name);
        const bIndex = PREDEFINED_FLAG_ORDER.indexOf(b.name);
        return aIndex - bIndex;
      }
      if (!aIsDefault && !bIsDefault) {
        return a.name.localeCompare(b.name);
      }
      return aIsDefault ? -1 : 1;
    });
  }, [flags]);

  const flagCounts: Record<string, number> = {};
  let unflagged = 0;
  for (const s of sentences) {
    if (s.flag_id) flagCounts[s.flag_id] = (flagCounts[s.flag_id] || 0) + 1;
    else unflagged++;
  }

  const filteredFlags = sortedFlags.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DropdownMenu
      onOpenChange={(isOpen) => {
        if (!isOpen) setSearch("");
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-7 w-7 flex-shrink-0",
            value
              ? "text-orange-600 bg-orange-50 hover:bg-orange-100"
              : "text-muted-foreground hover:text-foreground"
          )}
          title="Filter by flag"
        >
          <Flag className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Filter by Flag</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-2 py-1">
          <Input
            placeholder="Search flags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-sm"
            autoFocus
            onKeyDown={(e) => e.stopPropagation()}
          />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onChange(null)}
          className={value === null ? "bg-accent" : ""}
        >
          All Sentences ({sentences.length})
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onChange("unflagged")}
          className={value === "unflagged" ? "bg-accent" : ""}
        >
          Unflagged ({unflagged})
        </DropdownMenuItem>
        {filteredFlags.length === 0 && search && (
          <div className="px-2 py-2 text-xs text-muted-foreground">
            No flags found
          </div>
        )}
        {filteredFlags.map((flag) => (
          <DropdownMenuItem
            key={flag.id}
            onClick={() => onChange(flag.id)}
            className={value === flag.id ? "bg-accent" : ""}
          >
            {flag.name} ({flagCounts[flag.id] || 0})
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default SentenceFlagFilterDropdown;
