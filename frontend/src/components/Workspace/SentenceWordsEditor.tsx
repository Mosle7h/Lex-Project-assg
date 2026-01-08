import React, { useCallback, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { MessageSquare, Pencil } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { getFeatureBadgeClasses } from "@/lib/wfFeatures";
import { cn } from "@/lib/utils";
import {
  useUpdateSentenceWords,
  useBulkReplaceWordforms,
  useBulkReplaceSubglosses,
} from "@/hooks/sentences";
import SearchLinkedWordsModal from "./LinkedWordsSearchModal";
import { SubglossDisplay } from "./SubglossDisplay";
import type { GraphSearchNodeType, LinkedWord } from "@/types/api";

interface Word {
  wordform?: string;
  subgloss?: string;
  metadata?: {
    meaning?: string;
    punctuation_after?: string;
  };
  wf_identifier?: string;
}

interface SentenceWordsEditorProps {
  sentenceId: string;
  words: Word[];
  className?: string;
  onSaved?: (next: Word[]) => void;
  projectId: string;
}

const SentenceWordsEditor: React.FC<SentenceWordsEditorProps> = ({
  sentenceId,
  words: wordsProp,
  className,
  onSaved,
  projectId,
}) => {
  const [words, setWords] = useState<Word[]>(wordsProp);
  React.useEffect(() => {
    setWords(wordsProp);
  }, [wordsProp]);
  const { mutateAsync: updateWordsAsync } = useUpdateSentenceWords();
  const { mutateAsync: bulkReplaceWordformsAsync } = useBulkReplaceWordforms();
  const { mutateAsync: bulkReplaceSubglossesAsync } =
    useBulkReplaceSubglosses();

  const isEnglishText = useCallback((text: string): boolean => {
    // Check if text contains primarily Latin/ASCII characters
    return /^[\x20-\x7E\u00A0-\u00FF\s]*$/.test(text);
  }, []);

  const parseIdentifierFeatures = useCallback(
    (identifier: string): Array<{ key: string; value: string }> => {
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
    },
    []
  );

  const save = useCallback(async () => {
    try {
      await updateWordsAsync({
        id: sentenceId,
        data: { words: words as unknown as Record<string, unknown>[] },
      });
      onSaved?.(words);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update words");
    }
  }, [sentenceId, updateWordsAsync, words, onSaved]);

  // Only save on blur of fields

  const handleFieldChange = (
    index: number,
    field: "subgloss" | "meaning" | "punctuation_after",
    value: string
  ) => {
    setWords((prev) =>
      prev.map((w, i) => {
        if (i !== index) return w;
        if (field === "subgloss") return { ...w, subgloss: value };
        const metadata = { ...(w.metadata || {}) } as NonNullable<
          Word["metadata"]
        >;
        if (field === "meaning") metadata.meaning = value;
        if (field === "punctuation_after") metadata.punctuation_after = value;
        return { ...w, metadata };
      })
    );
  };

  // Subgloss via graph picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);
  const [nodeType, setNodeType] = useState<GraphSearchNodeType>("subgloss");
  const linkedIds = new Set<string>();

  const openSubglossPicker = (index: number) => {
    setPickerIndex(index);
    setNodeType("subgloss");
    setPickerOpen(true);
  };

  const openWordformPicker = (index: number) => {
    setPickerIndex(index);
    setNodeType("wordform");
    setPickerOpen(true);
  };

  const handleSelectSubgloss = async (item: LinkedWord) => {
    const identifier = (item["identifier"] as string) || "";
    if (pickerIndex == null) return;
    const next = words.map((w, i) =>
      i === pickerIndex ? { ...w, subgloss: identifier } : w
    );
    setWords(next);
    setPickerOpen(false);
    try {
      await updateWordsAsync({
        id: sentenceId,
        data: { words: next as unknown as Record<string, unknown>[] },
      });
      onSaved?.(next);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update words");
    }
  };

  const handleSelectWordform = async (item: LinkedWord) => {
    const identifier = String(item.identifier ?? "");
    if (pickerIndex == null) return;
    const next = words.map((w, i) =>
      i === pickerIndex ? { ...w, wf_identifier: identifier } : w
    );
    setWords(next);
    setPickerOpen(false);
    try {
      await updateWordsAsync({
        id: sentenceId,
        data: { words: next as unknown as Record<string, unknown>[] },
      });
      onSaved?.(next);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update words");
    }
  };

  // Handle bulk update for wordforms and subglosses
  const handleBulkUpdate = async (
    selectedSentenceIds: string[],
    newValue: string
  ) => {
    if (pickerIndex !== null && nodeType) {
      const currentWord = words[pickerIndex];
      const oldValue =
        nodeType === "wordform"
          ? currentWord.wf_identifier
          : currentWord.subgloss;

      if (!oldValue) {
        toast.error("No current value found for bulk update");
        return;
      }

      try {
        if (nodeType === "wordform") {
          await bulkReplaceWordformsAsync({
            projectId,
            sentenceIds: selectedSentenceIds,
            oldWordform: oldValue,
            newWordform: newValue,
          });
        } else if (nodeType === "subgloss") {
          await bulkReplaceSubglossesAsync({
            projectId,
            sentenceIds: selectedSentenceIds,
            oldSubgloss: oldValue,
            newSubgloss: newValue,
          });
        }

        toast.success(
          `Successfully updated ${selectedSentenceIds.length} sentence${
            selectedSentenceIds.length > 1 ? "s" : ""
          }`
        );
      } catch (error) {
        console.error("Bulk update failed:", error);
        toast.error("Failed to update sentences. Please try again.");
      }
    }
  };

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div
            className="flex items-center gap-2 cursor-help"
            title="Individual words that make up this sentence. Shows wordform identifiers, subgloss translations, meanings, and punctuation. This data is read-only and comes from the import process."
          >
            <MessageSquare className="h-5 w-5" />
            Sentence Words
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {words.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground border-b">
                  <th className="text-left py-2 pr-3 w-[35%]">WF Identifier</th>
                  <th className="text-left py-2 pr-3 w-[10%]">Diac</th>
                  <th className="text-left py-2 pr-3 w-[35%]">Subgloss</th>
                  <th className="text-left py-2 pr-3 w-[20%]">Metadata</th>
                </tr>
              </thead>
              <tbody>
                {words.map((word, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 pr-3 align-top w-[35%]">
                      <div className="flex flex-col justify-between h-full gap-2">
                        {word.wf_identifier ? (
                          <div className="flex flex-wrap gap-2">
                            {parseIdentifierFeatures(word.wf_identifier).map(
                              ({ key, value }, idx) => (
                                <Badge
                                  key={`${key}-${idx}`}
                                  variant="secondary"
                                  className={clsx(
                                    "font-mono text-[13px] leading-4 break-all",
                                    getFeatureBadgeClasses(key)
                                  )}
                                >
                                  <span className="opacity-70 whitespace-nowrap">
                                    {key}:
                                  </span>{" "}
                                  <span
                                    className={clsx(
                                      "break-words whitespace-normal",
                                      isEnglishText(value) &&
                                        "font-mono font-medium"
                                    )}
                                  >
                                    {value}
                                  </span>
                                </Badge>
                              )
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                        <div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openWordformPicker(index)}
                            className="h-7 w-7 p-0 bg-blue-50/50 hover:bg-blue-100 border-blue-200"
                            title="Change Wordform"
                          >
                            <Pencil className="h-3.5 w-3.5 text-blue-600" />
                          </Button>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 pr-3 align-top w-[10%] text-xl">
                      {
                        parseIdentifierFeatures(word.wf_identifier || "").find(
                          (f) => f.key === "diac"
                        )?.value
                      }
                    </td>
                    <td className="py-2 pr-3 align-top w-[35%] whitespace-normal break-words">
                      <div className="flex flex-col justify-between h-full gap-2">
                        <div className="text-sm">
                          <SubglossDisplay subgloss={word.subgloss || ""} />
                        </div>
                        <div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openSubglossPicker(index)}
                            className="h-7 w-7 p-0 bg-purple-50/50 hover:bg-purple-100 border-purple-200"
                            title="Pick Subgloss"
                          >
                            <Pencil className="h-3.5 w-3.5 text-purple-600" />
                          </Button>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 pr-3 align-top w-[20%]">
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">
                            Meaning
                          </label>
                          <Input
                            value={word.metadata?.meaning || ""}
                            onChange={(e) =>
                              handleFieldChange(
                                index,
                                "meaning",
                                e.target.value
                              )
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const input = e.currentTarget;
                                (async () => {
                                  await save();
                                  input.blur();
                                })();
                              }
                            }}
                            onBlur={() => void save()}
                            className="w-full bg-transparent outline-none border-2 border-border hover:border-border focus:border-accent transition-colors"
                            placeholder="Enter meaning"
                          />
                        </div>
                        <Separator />
                        <div>
                          <label className="text-xs text-muted-foreground mb-1 block">
                            Punctuation After
                          </label>
                          <Input
                            value={word.metadata?.punctuation_after || ""}
                            onChange={(e) =>
                              handleFieldChange(
                                index,
                                "punctuation_after",
                                e.target.value
                              )
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const input = e.currentTarget;
                                (async () => {
                                  await save();
                                  input.blur();
                                })();
                              }
                            }}
                            onBlur={() => void save()}
                            className="w-full bg-transparent outline-none border-2 border-border hover:border-border focus:border-accent transition-colors"
                            placeholder="Enter punctuation"
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-4">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No sentence words available.</p>
            <p className="text-xs mt-1">
              This data comes from the import process.
            </p>
          </div>
        )}
        <SearchLinkedWordsModal
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          nodeType={nodeType}
          setNodeType={setNodeType}
          onAdd={async (item) =>
            nodeType === "wordform"
              ? handleSelectWordform(item)
              : handleSelectSubgloss(item)
          }
          linkedIds={linkedIds}
          restrictToWordform={nodeType === "wordform"}
          restrictToSubgloss={nodeType === "subgloss"}
          useSelectLabel={true}
          enableBulkUpdate={true}
          projectId={projectId}
          currentValue={
            pickerIndex !== null
              ? nodeType === "wordform"
                ? words[pickerIndex]?.wf_identifier
                : words[pickerIndex]?.subgloss
              : undefined
          }
          initialSelectedId={sentenceId}
          onBulkUpdate={handleBulkUpdate}
        />
      </CardContent>
    </Card>
  );
};

export default SentenceWordsEditor;
