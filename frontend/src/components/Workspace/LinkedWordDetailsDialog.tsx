import type { GraphSearchNodeType, LinkedWord } from "@/types/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { getFeatureBadgeClasses } from "@/lib/wfFeatures";
import clsx from "clsx";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SubglossDisplay } from "./SubglossDisplay";

interface LinkedWordDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: LinkedWord | null;
  fallbackNodeType: GraphSearchNodeType;
}

// Checks if a string is considered a "long token" for display purposes
const isLongToken = (s: string) => s.length > 40;

// Parse an identifier string into key:value pairs, filtering out any with value 'na'
// For subgloss nodes, split on "///" instead and treat parts as values without keys
const parseIdentifierFeatures = (
  identifier: string,
  isSubgloss: boolean = false
): Array<{ key: string; value: string }> => {
  // For subgloss, split on "///" and create features without keys
  if (isSubgloss) {
    return identifier
      .split("///")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((part, idx) => ({
        key: idx === 0 ? "meaning" : `part${idx}`,
        value: part,
      }));
  }

  // For wordform, split on "//" and parse key:value pairs
  return identifier
    .split("//")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((pair) => {
      const idx = pair.indexOf(":");
      if (idx === -1) return null;
      const key = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      if (!key || !value || value === "na") return null;
      // Hide enc*/prc* fields when their value is '0'
      const isAffix = key.startsWith("enc") || key.startsWith("prc");
      if (isAffix && value === "0") return null;
      return { key, value };
    })
    .filter((x): x is { key: string; value: string } => !!x);
};

// Renders a value based on its type and key
const renderValue = (key: string, val: unknown) => {
  if (val === null || val === undefined) {
    return <span className="text-muted-foreground">—</span>;
  }
  const t = typeof val;
  if (t === "string") {
    const str = val as string;
    if (key === "identifier" || isLongToken(str)) {
      return <code className="font-mono text-[14px] break-all">{str}</code>;
    }
    return <span className="break-words text-[16px]">{str}</span>;
  }
  if (t === "number" || t === "boolean") {
    return <span className="break-words text-[16px]">{String(val)}</span>;
  }
  try {
    return (
      <pre className="bg-muted/40 rounded p-2 text-xs leading-relaxed whitespace-pre-wrap">
        {JSON.stringify(val, null, 2)}
      </pre>
    );
  } catch {
    return <span className="break-words">{String(val)}</span>;
  }
};

export function LinkedWordDetailsDialog({
  open,
  onOpenChange,
  item,
  fallbackNodeType,
}: LinkedWordDetailsDialogProps) {
  if (!item) return null;

  // Determine the node type, falling back if not present
  const nodeType =
    (item["node_type"] as string | undefined) ?? fallbackNodeType;
  const label =
    nodeType === "wordform"
      ? "WordForm"
      : nodeType === "lexeme"
      ? "Lexeme"
      : String(nodeType);

  // Primary fields to show at the top
  const primary = new Set(["name", "ar_name", "identifier", "node_type"]);
  const entries = Object.entries(item);
  const ordered = [
    ...entries.filter(([k]) => primary.has(k)),
    ...entries.filter(([k]) => !primary.has(k)),
  ];

  // Extract identifier features for WordForm and Subgloss nodes
  const identifier = (item["identifier"] as string) ?? "";
  const features =
    (nodeType === "wordform" || nodeType === "subgloss") && identifier
      ? parseIdentifierFeatures(identifier, nodeType === "subgloss")
      : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle
            className="cursor-help"
            title="Detailed information about this word from the lexicon, including its properties, features, and metadata."
          >
            Word Details
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-2">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="truncate max-w-[24rem] font-semibold text-lg">
                  {(item["name"] as string) ||
                    (item["ar_name"] as string) ||
                    (item["meaning"] as string) ||
                    (item["identifier"] as string) ||
                    "Untitled"}
                </div>
                {nodeType === "lexeme" && (
                  <div className="text-sm text-muted-foreground font-mono break-all">
                    {(item["identifier"] as string) ?? ""}
                  </div>
                )}
              </div>
              <Badge variant="outline" className="shrink-0">
                {label}
              </Badge>
            </div>
            {features.length > 0 && (
              <div>
                {nodeType === "subgloss" ? (
                  <SubglossDisplay subgloss={identifier} />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {features.map(({ key, value }, idx) => (
                      <Badge
                        key={`${key}-${idx}`}
                        variant="secondary"
                        className={clsx(
                          "text-[13px] leading-4 break-all",
                          "font-mono " + getFeatureBadgeClasses(key)
                        )}
                      >
                        <span className="opacity-70">{key}:</span> {value}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
            <Separator />
            <div className="space-y-3">
              {ordered.map(([key, value]) => (
                <div key={key} className="grid grid-cols-12 gap-3 text-sm">
                  <div className="col-span-4 md:col-span-3 text-muted-foreground truncate">
                    {key}
                  </div>
                  <div className="col-span-8 md:col-span-9 min-w-0">
                    {renderValue(key, value)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
