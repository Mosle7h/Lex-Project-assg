import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SubglossDisplayProps {
  subgloss: string;
  className?: string;
}

// Parses a subgloss string by splitting on "///"
// Returns an array of parts (typically 2: first and second part)
const parseSubgloss = (subgloss: string): string[] => {
  const parts = subgloss
    .split("///")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [subgloss];
};

export function SubglossDisplay({ subgloss, className }: SubglossDisplayProps) {
  if (!subgloss) {
    return <span className="text-muted-foreground">—</span>;
  }

  const parts = parseSubgloss(subgloss);

  // If there's only one part, display it normally
  if (parts.length === 1) {
    return <span className={cn("break-words", className)}>{parts[0]}</span>;
  }

  // Two part pill design
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {parts.map((part, idx) => {
        // First pill: English meaning with en: key
        if (idx === 0) {
          return (
            <Badge
              key={idx}
              variant="secondary"
              className={cn(
                "text-[13px] leading-4 break-all px-2.5 py-0.5",
                "bg-blue-50 text-blue-900"
              )}
            >
              <span className="opacity-70 whitespace-nowrap break-normal">
                en:
              </span>{" "}
              <span className="font-mono font-medium break-words whitespace-normal">
                {part}
              </span>
            </Badge>
          );
        }

        // Second pill: parse arabic-english;meanings-pos format
        const firstDash = part.indexOf("-");
        if (firstDash === -1) {
          // No dash, just show as-is
          return (
            <Badge
              key={idx}
              variant="secondary"
              className={cn(
                "text-[13px] font-medium leading-4 break-all px-2.5 py-0.5",
                "bg-fuchsia-50 text-fuchsia-900"
              )}
            >
              {part}
            </Badge>
          );
        }

        const arabic = part.slice(0, firstDash).trim();
        const rest = part.slice(firstDash + 1).trim();

        // Extract POS from the end (after last dash)
        const lastDash = rest.lastIndexOf("-");
        let englishPart = rest;
        let pos = "";

        if (lastDash > -1) {
          pos = rest.slice(lastDash + 1).trim();
          englishPart = rest.slice(0, lastDash).trim();
        }

        const badges = [];

        // Arabic badge
        if (arabic) {
          badges.push(
            <Badge
              key={`${idx}-ar`}
              variant="secondary"
              className={cn(
                "leading-4 text-[13px] break-all px-2.5 py-0.5",
                "bg-blue-50 text-blue-900"
              )}
            >
              <span className="opacity-70 whitespace-nowrap break-normal">
                ar:
              </span>{" "}
              <span className="font-mono break-words whitespace-normal">
                {arabic}
              </span>
            </Badge>
          );
        }

        // Combined English meanings badge (all together with semicolons preserved)
        if (englishPart) {
          badges.push(
            <Badge
              key={`${idx}-subgloss`}
              variant="secondary"
              className={cn(
                "text-[13px] leading-4 break-all px-2.5 py-0.5",
                "bg-blue-50 text-blue-900"
              )}
            >
              <span className="opacity-70 whitespace-nowrap break-normal">
                meanings:
              </span>{" "}
              <span className="font-mono font-medium break-words whitespace-normal">
                {englishPart}
              </span>
            </Badge>
          );
        }

        // POS badge
        if (pos) {
          badges.push(
            <Badge
              key={`${idx}-pos`}
              variant="secondary"
              className={cn(
                "text-[13px] leading-4 break-all px-2.5 py-0.5",
                "bg-fuchsia-50 text-fuchsia-900"
              )}
            >
              <span className="opacity-70 whitespace-nowrap break-normal">
                pos:
              </span>{" "}
              <span className="font-mono font-medium break-words whitespace-normal">
                {pos}
              </span>
            </Badge>
          );
        }

        return badges;
      })}
    </div>
  );
}
