import React, { useCallback, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  useUpdateSentenceArabicVariations,
  useBulkReplaceWordforms,
  useBulkReplaceSubglosses,
} from "@/hooks/sentences";
import type { GraphSearchNodeType, LinkedWord } from "@/types/api";
import SearchLinkedWordsModal from "./LinkedWordsSearchModal";
import { SubglossDisplay } from "./SubglossDisplay";
import {
  ChevronDown as ChevronDownIcon,
  ChevronUp,
  Languages,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { getFeatureBadgeClasses } from "@/lib/wfFeatures";

interface Word {
  wordform?: string;
  subgloss?: string;
  metadata?: {
    meaning?: string;
    punctuation_after?: string;
  };
  wf_identifier?: string;
}

interface ArabicVariationsEditorProps {
  sentenceId: string;
  variations: Word[][];
  className?: string;
  onSaved?: (next: Word[][]) => void;
  projectId: string;
}

const ArabicVariationsEditor: React.FC<ArabicVariationsEditorProps> = ({
  sentenceId,
  variations: variationsProp,
  className,
  onSaved,
  projectId,
}) => {
  const [variations, setVariations] = useState<Word[][]>(variationsProp);
  React.useEffect(() => {
    setVariations(variationsProp);
  }, [variationsProp]);
  const { mutateAsync: updateArabicAsync } =
    useUpdateSentenceArabicVariations();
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
      await updateArabicAsync({
        id: sentenceId,
        data: {
          arabic_variations: variations as unknown as Record<
            string,
            unknown
          >[][],
        },
      });
      onSaved?.(variations);
    } catch {
      toast.error("Failed to update Arabic variations");
    }
  }, [sentenceId, updateArabicAsync, variations, onSaved]);

  const persist = useCallback(
    async (next: Word[][]) => {
      try {
        await updateArabicAsync({
          id: sentenceId,
          data: {
            arabic_variations: next as unknown as Record<string, unknown>[][],
          },
        });
        setVariations(next);
        onSaved?.(next);
      } catch {
        toast.error("Failed to update Arabic variations");
      }
    },
    [sentenceId, updateArabicAsync, onSaved]
  );

  const handleFieldChange = (
    vIdx: number,
    wIdx: number,
    field: "subgloss" | "meaning" | "punctuation_after",
    value: string
  ) => {
    setVariations((prev) =>
      prev.map((v, i) =>
        i !== vIdx
          ? v
          : v.map((w, j) => {
              if (j !== wIdx) return w;
              if (field === "subgloss") return { ...w, subgloss: value };
              const metadata = { ...(w.metadata || {}) } as NonNullable<
                Word["metadata"]
              >;
              if (field === "meaning") metadata.meaning = value;
              if (field === "punctuation_after")
                metadata.punctuation_after = value;
              return { ...w, metadata };
            })
      )
    );
  };

  const moveWord = (vIdx: number, from: number, to: number) => {
    setVariations((prev) =>
      prev.map((v, i) => {
        if (i !== vIdx || to < 0 || to >= v.length) return v;
        const next = [...v];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      })
    );
  };

  const removeWord = (vIdx: number, wIdx: number) => {
    setVariations((prev) =>
      prev.map((v, i) => (i !== vIdx ? v : v.filter((_, j) => j !== wIdx)))
    );
  };

  const addWord = (vIdx: number) => {
    setVariations((prev) =>
      prev.map((v, i) =>
        i !== vIdx
          ? v
          : [
              ...v,
              {
                wf_identifier: "",
                subgloss: "",
                metadata: { meaning: "", punctuation_after: "" },
              },
            ]
      )
    );
  };

  const addVariation = () => {
    const next = [...variations, [] as Word[]];
    void persist(next);
  };

  const removeVariation = (vIdx: number) => {
    const next = variations.filter((_, i) => i !== vIdx);
    void persist(next);
  };

  // Wordform picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerVIdx, setPickerVIdx] = useState<number | null>(null);
  const [pickerWIdx, setPickerWIdx] = useState<number | null>(null);
  const [nodeType, setNodeType] = useState<GraphSearchNodeType>("wordform");
  const linkedIds = useMemo(() => new Set<string>(), []);

  const openPicker = (vIdx: number, wIdx: number) => {
    setPickerVIdx(vIdx);
    setPickerWIdx(wIdx);
    setNodeType("wordform");
    setPickerOpen(true);
  };

  const openSubglossPicker = (vIdx: number, wIdx: number) => {
    setPickerVIdx(vIdx);
    setPickerWIdx(wIdx);
    setNodeType("subgloss");
    setPickerOpen(true);
  };

  // Bulk update (affects both words and arabic variations in backend)
  const handleBulkUpdate = async (
    selectedSentenceIds: string[],
    newValue: string
  ) => {
    if (pickerVIdx == null || pickerWIdx == null) return;
    const currentWord = variations[pickerVIdx]?.[pickerWIdx];
    if (!currentWord) return;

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
      } else {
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
  };

  const handleAddWordform = async (item: LinkedWord) => {
    if (pickerVIdx == null || pickerWIdx == null) return;
    const identifier = String(item.identifier ?? "");
    setVariations((prev) =>
      prev.map((v, i) =>
        i !== pickerVIdx
          ? v
          : v.map((w, j) =>
              j === pickerWIdx ? { ...w, wf_identifier: identifier } : w
            )
      )
    );
    setPickerOpen(false);
    await save();
  };

  const handleAddSubgloss = async (item: LinkedWord) => {
    if (pickerVIdx == null || pickerWIdx == null) return;
    const identifier = (item["identifier"] as string) || "";
    const next = variations.map((v, i) =>
      i !== pickerVIdx
        ? v
        : v.map((w, j) =>
            j === pickerWIdx ? { ...w, subgloss: identifier } : w
          )
    );
    setVariations(next);
    setPickerOpen(false);
    try {
      await updateArabicAsync({
        id: sentenceId,
        data: {
          arabic_variations: next as unknown as Record<string, unknown>[][],
        },
      });
      onSaved?.(next);
    } catch {
      toast.error("Failed to update Arabic variations");
    }
  };

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div
            className="flex items-center gap-2 cursor-help"
            title="Alternative Arabic phrasings or word orderings of this sentence. Each variation contains individual words with their wordforms, subgloss translations, meanings, and punctuation."
          >
            <Languages className="h-5 w-5" />
            Arabic Variations
          </div>
          <Button
            size="sm"
            onClick={addVariation}
            className="h-8 bg-black hover:bg-gray-800 text-white"
          >
            <Plus className="h-4 w-4 mr-1" /> Add Variation
          </Button>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {variations.map((variation, vIdx) => (
            <div key={vIdx} className="p-4 border rounded-md bg-muted/50">
              <h4 className="text-sm font-medium mb-3 flex items-center justify-between">
                <span>Variation {vIdx + 1}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeVariation(vIdx)}
                  className="h-7 text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-muted-foreground border-b">
                      <th className="text-left py-2 pr-3 w-[30%]">
                        WF Identifier
                      </th>
                      <th className="text-left py-2 pr-3 w-[10%]">Diac</th>
                      <th className="text-left py-2 pr-3 w-[30%]">Subgloss</th>
                      <th className="text-left py-2 pr-3 w-[20%]">Metadata</th>
                      <th className="text-right py-2 pl-3 w-[10%]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {variation.map((word, wIdx) => (
                      <tr key={wIdx} className="border-b last:border-0">
                        <td className="py-2 pr-3 align-top w-[30%]">
                          <div className="flex flex-col justify-between h-full gap-2">
                            {word.wf_identifier ? (
                              <div className="flex flex-wrap gap-2">
                                {parseIdentifierFeatures(
                                  word.wf_identifier
                                ).map(({ key, value }, idx) => (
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
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                            <div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openPicker(vIdx, wIdx)}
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
                            parseIdentifierFeatures(
                              word.wf_identifier || ""
                            ).find((f) => f.key === "diac")?.value
                          }
                        </td>
                        <td className="py-2 pr-3 align-top w-[30%] whitespace-normal break-words">
                          <div className="flex flex-col justify-between h-full gap-2">
                            <div className="text-sm">
                              <SubglossDisplay subgloss={word.subgloss || ""} />
                            </div>
                            <div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openSubglossPicker(vIdx, wIdx)}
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
                                    vIdx,
                                    wIdx,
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
                                    vIdx,
                                    wIdx,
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
                        <td className="py-2 pl-3 align-top w-[10%] whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveWord(vIdx, wIdx, wIdx - 1)}
                              disabled={wIdx === 0}
                              className="h-7"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveWord(vIdx, wIdx, wIdx + 1)}
                              disabled={wIdx === variation.length - 1}
                              className="h-7"
                            >
                              <ChevronDownIcon className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeWord(vIdx, wIdx)}
                              className="h-7 text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addWord(vIdx)}
                  className="h-8"
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Word
                </Button>
              </div>
            </div>
          ))}
          {variations.length === 0 && (
            <div className="text-center text-muted-foreground py-4">
              <Languages className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No Arabic variations yet.</p>
              <p className="text-xs">Click "Add Variation" to create one.</p>
            </div>
          )}
        </div>
        <SearchLinkedWordsModal
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          nodeType={nodeType}
          setNodeType={setNodeType}
          onAdd={async (item) =>
            nodeType === "wordform"
              ? handleAddWordform(item)
              : handleAddSubgloss(item)
          }
          linkedIds={linkedIds}
          restrictToWordform={nodeType === "wordform"}
          restrictToSubgloss={nodeType === "subgloss"}
          useSelectLabel={true}
          enableBulkUpdate={true}
          projectId={projectId}
          currentValue={
            pickerVIdx !== null && pickerWIdx !== null
              ? nodeType === "wordform"
                ? variations[pickerVIdx]?.[pickerWIdx]?.wf_identifier
                : variations[pickerVIdx]?.[pickerWIdx]?.subgloss
              : undefined
          }
          initialSelectedId={sentenceId}
          onBulkUpdate={handleBulkUpdate}
        />
      </CardContent>
    </Card>
  );
};

export default ArabicVariationsEditor;
