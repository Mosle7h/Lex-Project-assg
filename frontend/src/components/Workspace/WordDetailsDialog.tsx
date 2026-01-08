import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SubglossDisplay } from "./SubglossDisplay";

export interface WordDetails {
  wf_identifier?: string;
  subgloss?: string;
  metadata?: Record<string, unknown>;
}

interface WordDetailsDialogProps {
  open: boolean;
  word: WordDetails | null;
  onClose: () => void;
}

export const WordDetailsDialog: React.FC<WordDetailsDialogProps> = ({
  open,
  word,
  onClose,
}) => {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Word Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 text-sm">
          <div>
            <span className="font-medium">Identifier:</span>{" "}
            <span className="font-mono break-all">
              {word?.wf_identifier || "—"}
            </span>
          </div>
          <div>
            <span className="font-medium">Subgloss:</span>{" "}
            <SubglossDisplay subgloss={word?.subgloss || ""} />
          </div>
          <div>
            <span className="font-medium">Metadata:</span>
            <pre className="mt-1 p-2 bg-muted rounded overflow-auto text-xs">
              {JSON.stringify(word?.metadata ?? {}, null, 2)}
            </pre>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WordDetailsDialog;
