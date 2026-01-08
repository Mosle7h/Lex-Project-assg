import React, { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Badge } from "../ui/badge";
import { LoadingSpinner } from "../ui/loading-spinner";
import { useAnalyzeWord, useAddWfAnalysisToGraph } from "@/hooks/aiWords";
import type { AIAnalysis } from "@/types/api";
import clsx from "clsx";
import { getFeatureBadgeClasses } from "@/lib/wfFeatures";

interface CreateWordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
  initialWord?: string;
}

// Render a pill-like button representing a wordform candidate
const Candidate: React.FC<{
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}> = ({ selected, disabled, onClick, children }) => (
  <button
    type="button"
    className={clsx(
      "w-full px-3 py-2 rounded-md border text-sm text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
      selected
        ? "bg-blue-50 border-blue-500 ring-2 ring-blue-200 shadow-md text-blue-900"
        : "bg-white hover:bg-gray-50 border-gray-200",
      disabled && "opacity-60 cursor-not-allowed"
    )}
    onClick={onClick}
    disabled={disabled}
    aria-pressed={selected}
  >
    {children}
  </button>
);

const CreateWordModal: React.FC<CreateWordModalProps> = ({
  open,
  onOpenChange,
  onCreated,
  initialWord,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [word, setWord] = useState(initialWord ?? "");
  const [chosenLabel, setChosenLabel] = useState<string>("");
  const [chosenAnalysis, setChosenAnalysis] = useState<AIAnalysis | null>(null);
  const [chosenSubgloss, setChosenSubgloss] = useState<string>("");

  const { mutateAsync: analyzeAsync, isPending: analyzing } = useAnalyzeWord();
  const { mutateAsync: addAsync, isPending: creating } =
    useAddWfAnalysisToGraph();

  const [analyses, setAnalyses] = useState<AIAnalysis[]>([]);
  const labels = useMemo(() => {
    const set = new Set<string>();
    for (const a of analyses) {
      const lex = String(a["lex"] ?? "");
      const stemgloss = String(a["stemgloss"] ?? "");
      const pos = String(a["pos"] ?? "");
      set.add(`${lex}-${stemgloss}-${pos}`);
    }
    return Array.from(set);
  }, [analyses]);

  const grouped = useMemo(() => {
    const map: Record<string, AIAnalysis[]> = {};
    for (const a of analyses) {
      const lex = String(a["lex"] ?? "");
      const stemgloss = String(a["stemgloss"] ?? "");
      const pos = String(a["pos"] ?? "");
      const key = `${lex}-${stemgloss}-${pos}`;
      if (!map[key]) map[key] = [];
      map[key].push(a);
    }
    return map;
  }, [analyses]);

  const subglossOptions = useMemo(() => {
    if (!chosenAnalysis) return [];
    const sg = String(chosenAnalysis["stemgloss"] ?? "");
    return sg
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }, [chosenAnalysis]);

  // Build wf_identifier style string from an analysis
  const buildWfIdentifier = (analysis: AIAnalysis): string => {
    const idAttrs = [
      "diac",
      "lex",
      "stemgloss",
      "pos",
      "asp",
      "mod",
      "vox",
      "per",
      "num",
      "gen",
      "stt",
      "cas",
      "prc0",
      "prc1",
      "prc1.5",
      "prc2",
      "prc3",
      "enc0",
      "enc1",
      "enc2",
    ];
    const parts: string[] = [];
    for (const attr of idAttrs) {
      const isAffix = attr.startsWith("prc") || attr.startsWith("enc");
      const defaultValue = isAffix ? "0" : "na";
      const raw = analysis[attr] as string | number | undefined;
      const value = raw == null ? defaultValue : String(raw);
      parts.push(`${attr}:${value}`);
    }
    return parts.join("//");
  };

  // Parse identifier into key/value pairs, following same filters as sentence words
  const parseIdentifierFeatures = (
    identifier: string
  ): Array<{ key: string; value: string }> => {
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
        const isAffix = key.startsWith("enc") || key.startsWith("prc");
        if (isAffix && value === "0") return null;
        return { key, value };
      })
      .filter((x): x is { key: string; value: string } => !!x);
  };

  const resetAll = () => {
    setStep(1);
    setWord(initialWord ?? "");
    setAnalyses([]);
    setChosenLabel("");
    setChosenAnalysis(null);
    setChosenSubgloss("");
  };

  // Update word state when initialWord changes
  useEffect(() => {
    if (open && initialWord !== undefined) {
      setWord(initialWord);
    }
  }, [open, initialWord]);

  const close = (nextOpen: boolean) => {
    if (!nextOpen) resetAll();
    onOpenChange(nextOpen);
  };

  const onNext = async () => {
    if (!word.trim()) return;
    const res = await analyzeAsync(word.trim());
    const arr = Array.isArray(res) ? (res as AIAnalysis[]) : [];
    setAnalyses(arr);
    setStep(2);
  };

  const onCreate = async () => {
    if (!chosenAnalysis || !chosenSubgloss) return;
    await addAsync({ analysis: chosenAnalysis, subgloss: chosenSubgloss });
    onCreated?.();
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle
            className="cursor-help"
            title="Add a new word to the lexicon by analyzing its morphological features and selecting the appropriate wordform."
          >
            Create Word
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div
              className="font-medium cursor-help"
              title="Enter the Arabic word without diacritical marks. The system will analyze it and suggest possible wordforms."
            >
              Word to add - no diacritics
            </div>
            <Input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Enter Arabic word without diacritics"
              onKeyDown={(e) => {
                if (e.key === "Enter") void onNext();
              }}
            />
            <div className="flex justify-end">
              <Button
                onClick={() => void onNext()}
                disabled={analyzing || !word.trim()}
              >
                {analyzing ? (
                  <LoadingSpinner size="sm" className="mr-2" />
                ) : null}
                Next
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div
                className="font-medium cursor-help"
                title="Select the base lexeme that represents the root meaning of the word. Each lexeme shows its root, stem gloss, and part of speech."
              >
                Choose Lexeme
              </div>
              <Select
                value={chosenLabel}
                onValueChange={(lbl) => {
                  setChosenLabel(lbl);
                  setChosenAnalysis(null);
                  setChosenSubgloss("");
                }}
              >
                <SelectTrigger className="w-full truncate">
                  <SelectValue placeholder="Select lexeme" />
                </SelectTrigger>
                <SelectContent>
                  {labels.map((lbl) => (
                    <SelectItem
                      key={lbl}
                      value={lbl}
                      className="truncate"
                      title={lbl}
                    >
                      <span className="inline-block max-w-[26rem] truncate align-bottom">
                        {lbl}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div
                className="font-medium cursor-help"
                title="Select the specific wordform that matches your word. Each wordform shows morphological features like person, number, gender, case, and affixes."
              >
                Wordforms
              </div>
              <div className="max-h-[40vh] overflow-auto rounded border p-3">
                {!chosenLabel ? (
                  <div className="text-sm text-muted-foreground">
                    Select a lexeme to view wordforms
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {(grouped[chosenLabel] ?? []).map((a, idx) => {
                      const identifier = buildWfIdentifier(a);
                      const feats = parseIdentifierFeatures(identifier);
                      return (
                        <Candidate
                          key={idx}
                          selected={a === chosenAnalysis}
                          onClick={() =>
                            setChosenAnalysis((prev) => (prev === a ? null : a))
                          }
                        >
                          <div className="flex flex-wrap gap-2 min-w-0">
                            {feats.map(({ key, value }, i) => (
                              <Badge
                                key={`${key}-${i}`}
                                variant="secondary"
                                className={clsx(
                                  "font-mono text-[11px] leading-4",
                                  getFeatureBadgeClasses(key)
                                )}
                              >
                                <span className="opacity-70 mr-1">{key}:</span>
                                <span
                                  className="inline-block max-w-[20rem] align-bottom truncate"
                                  title={String(value)}
                                >
                                  {value}
                                </span>
                              </Badge>
                            ))}
                          </div>
                        </Candidate>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div
                className="font-medium cursor-help"
                title="Select the specific meaning or translation for this wordform. Multiple subglosses may be available if the word has different meanings in different contexts."
              >
                Chosen Subgloss
              </div>
              <Select
                value={chosenSubgloss}
                onValueChange={(v) => setChosenSubgloss(v)}
                disabled={!chosenAnalysis}
              >
                <SelectTrigger className="w-full" disabled={!chosenAnalysis}>
                  <SelectValue
                    placeholder={
                      chosenAnalysis
                        ? "Select subgloss"
                        : "Select a wordform first"
                    }
                  />
                </SelectTrigger>
                {chosenAnalysis && (
                  <SelectContent>
                    {subglossOptions.map((opt, i) => (
                      <SelectItem value={opt} key={i}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                )}
              </Select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <Button
                variant="outline"
                onClick={() => {
                  setStep(1);
                  setChosenLabel("");
                  setChosenAnalysis(null);
                  setChosenSubgloss("");
                }}
              >
                Back
              </Button>
              <Button
                onClick={() => void onCreate()}
                disabled={creating || !chosenAnalysis || !chosenSubgloss}
              >
                {creating ? (
                  <LoadingSpinner size="sm" className="mr-2" />
                ) : null}
                Create Word
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CreateWordModal;
