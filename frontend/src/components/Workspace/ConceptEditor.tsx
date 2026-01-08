import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import CustomFontColor from "./CustomFontColor";
import {
  Alignment,
  ClassicEditor,
  Essentials,
  Autoformat,
  Bold,
  Font,
  Italic,
  Underline,
  Strikethrough,
  Subscript,
  Superscript,
  BlockQuote,
  Heading,
  Image,
  ImageCaption,
  ImageStyle,
  ImageToolbar,
  ImageUpload,
  Indent,
  Link,
  List,
  MediaEmbed,
  Paragraph,
  PasteFromOffice,
  Table,
  TableToolbar,
  TextTransformation,
  WordCount,
  Base64UploadAdapter,
  type EditorConfig,
  RemoveFormat,
  GeneralHtmlSupport,
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";
import "./ConceptEditor.css";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { LoadingSpinner } from "../ui/loading-spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  Save,
  FileText,
  Eye,
  Clock,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Sparkles,
  Copy,
  FileDown,
  ChevronDown,
  Check,
  History,
  RotateCcw,
  ClipboardPaste,
  Flag,
  Trash2,
  LayoutGrid,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { DiffViewer } from "./DiffViewer";
import { VersionHistorySidebar } from "@/components/Workspace/VersionHistorySidebar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { LinkedWords } from "@/components/Workspace/LinkedWords";
import {
  useGenerateLessonForConcept,
  useLearningConcept,
  useSaveLearningConcept,
  useUpdateConceptGroup,
  useUpdateConceptFlag,
  useLearningConceptVersions,
  useDeleteLearningConcept,
} from "@/hooks/learningConcepts";
import { toast } from "sonner";
import type {
  ConceptGroupRead,
  ConceptFlagRead,
  ConceptVersionRead,
  LearningConceptWithContentRead,
} from "@/types/api";
import { useBlocker, useNavigate } from "@tanstack/react-router";

// The editor configuration remains the same
const editorConfiguration: EditorConfig = {
  plugins: [
    GeneralHtmlSupport,
    Font,
    Essentials,
    Autoformat,
    Alignment,
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Subscript,
    Superscript,
    BlockQuote,
    Heading,
    Image,
    ImageCaption,
    ImageStyle,
    ImageToolbar,
    ImageUpload,
    Indent,
    Link,
    List,
    MediaEmbed,
    Paragraph,
    PasteFromOffice,
    RemoveFormat,
    Table,
    TableToolbar,
    TextTransformation,
    WordCount,
    Base64UploadAdapter,
    CustomFontColor,
  ],
  toolbar: {
    items: [
      "undo",
      "redo",
      "|",
      "heading",
      "|",
      "alignment",
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "subscript",
      "superscript",
      "customFontColor",
      "fontBackgroundColor",
      "|",
      "link",
      "uploadImage",
      "insertTable",
      "blockQuote",
      "mediaEmbed",
      "|",
      "bulletedList",
      "numberedList",
      "outdent",
      "indent",
      "|",
      "removeFormat",
    ],
    shouldNotGroupWhenFull: true,
  },
  image: {
    toolbar: [
      "imageStyle:inline",
      "imageStyle:block",
      "imageStyle:side",
      "|",
      "toggleImageCaption",
      "imageTextAlternative",
    ],
  },
  table: {
    contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"],
  },
  language: "en",
  placeholder: "Start writing your concept content...",
  licenseKey: "GPL",
  heading: {
    options: [
      { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
      {
        model: "heading1",
        view: "h1",
        title: "Heading 1",
        class: "ck-heading_heading1",
      },
      {
        model: "heading2",
        view: "h2",
        title: "Heading 2",
        class: "ck-heading_heading2",
      },
      {
        model: "heading3",
        view: "h3",
        title: "Heading 3",
        class: "ck-heading_heading3",
      },
    ],
  },
  htmlSupport: {
    allow: [
      {
        name: /^(div|span|a|p)$/,
        classes: true,
        attributes: true, //{ onclick: true, onhover: true },
      },
      { name: "script", attributes: true, classes: true, styles: true },
    ],
  },
};

// TypeScript interfaces
interface ConceptEditorProps {
  conceptId: string;
  concept: LearningConceptWithContentRead;
  className?: string;
  groups: ConceptGroupRead[];
  flags: ConceptFlagRead[];
  setSelectedGroupId: (groupId: string | null) => void;
}

// Predefined flag options
const predefinedFlags = ["IN PROGRESS", "CHECK", "DONE"];

// Utility function to detect if majority of text is Arabic
const containsArabic = (text: string): boolean => {
  if (!text || text.trim().length === 0) return false;

  const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g;
  const letterRegex = /[\p{L}\p{N}]/gu; // All letters and numbers across all languages

  const arabicMatches = text.match(arabicRegex) || [];
  const allLetters = text.match(letterRegex) || [];

  if (allLetters.length === 0) return false;

  // Return true if more than 50% of letters are Arabic
  return arabicMatches.length / allLetters.length > 0.5;
};

export const ConceptEditorComponent: React.FC<ConceptEditorProps> = ({
  conceptId,
  concept,
  groups,
  flags,
  setSelectedGroupId,
}) => {
  const navigate = useNavigate();
  const [name, setName] = useState(concept.name);
  const [subtitle, setSubtitle] = useState(concept.subtitle || "");
  const [short_description, setShortDescription] = useState(
    concept.short_description || ""
  );
  const [prompt_context, setPromptContext] = useState(
    concept.prompt_context || ""
  );
  const [content, setContent] = useState(concept.lesson);
  const [wordCount, setWordCount] = useState(0);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);

  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);

  const isReadOnlyMode = isVersionHistoryOpen;

  const hasUnsavedChanges = useMemo(
    () =>
      Boolean(
        !isVersionHistoryOpen &&
          (name !== concept.name ||
            subtitle !== (concept.subtitle || "") ||
            short_description !== (concept.short_description || "") ||
            prompt_context !== (concept.prompt_context || "") ||
            content !== concept.lesson)
      ),
    [
      isVersionHistoryOpen,
      name,
      subtitle,
      short_description,
      prompt_context,
      content,
      concept,
    ]
  );

  const { proceed, reset, status } = useBlocker({
    shouldBlockFn: () => hasUnsavedChanges,
    withResolver: true,
    enableBeforeUnload: () => hasUnsavedChanges,
  });

  // Mutation for generating lessons
  const {
    mutateAsync: generateLessonAsync,
    isPending: isGeneratingLesson,
    isError: isGenerateLessonError,
    error: generateLessonError,
    status: generateLessonStatus,
    // data: generatedLesson,
  } = useGenerateLessonForConcept();

  const { mutateAsync: deleteConcept, isPending: isDeletingConcept } =
    useDeleteLearningConcept();

  // Mutation for saving concept content
  const {
    mutateAsync: saveConceptAsync,
    isPending: isSavingConcept,
    isError: isSaveConceptError,
    isSuccess: isSaveConceptSuccess,
    error: saveConceptError,
  } = useSaveLearningConcept();

  // Mutation for updating concept group
  const {
    mutateAsync: updateConceptGroupAsync,
    isPending: isUpdatingConceptGroup,
    isError: isUpdateConceptGroupError,
    error: updateConceptGroupError,
    variables: updateConceptGroupVariables,
  } = useUpdateConceptGroup();

  // Mutation for updating concept flag
  const {
    mutateAsync: updateConceptFlagAsync,
    isPending: isUpdatingConceptFlag,
    isError: isUpdateConceptFlagError,
    error: updateConceptFlagError,
    variables: updateConceptFlagVariables,
  } = useUpdateConceptFlag();

  // Hook to fetch the latest concept data
  const { refetch: refetchLatestConcept } = useLearningConcept(conceptId);

  const [groupSearch, setGroupSearch] = useState("");
  const [flagSearch, setFlagSearch] = useState("");

  const selectedGroup = useMemo(() => {
    if (updateConceptGroupVariables?.groupId) {
      return groups.find(
        (group) => group.id === updateConceptGroupVariables.groupId
      );
    }
    return concept.group;
  }, [groups, updateConceptGroupVariables, concept.group]);

  const selectedFlag = useMemo(() => {
    if (updateConceptFlagVariables?.flagId) {
      return flags.find(
        (flag) => flag.id === updateConceptFlagVariables.flagId
      );
    }
    return concept.flag;
  }, [flags, updateConceptFlagVariables, concept.flag]);

  const sortedGroups = useMemo(
    () => [...groups].sort((a, b) => a.name.localeCompare(b.name)),
    [groups]
  );

  const sortedFlags = useMemo(() => {
    const predefinedOrder = ["IN PROGRESS", "CHECK", "DONE"];

    return [...flags].sort((a, b) => {
      const aIsDefault = predefinedFlags.includes(a.name);
      const bIsDefault = predefinedFlags.includes(b.name);

      // If both are predefined flags, sort by the specific order
      if (aIsDefault && bIsDefault) {
        const aIndex = predefinedOrder.indexOf(a.name);
        const bIndex = predefinedOrder.indexOf(b.name);
        return aIndex - bIndex;
      }

      // If both are custom flags, sort alphabetically
      if (!aIsDefault && !bIsDefault) {
        return a.name.localeCompare(b.name);
      }

      // Predefined flags come first
      return aIsDefault ? -1 : 1;
    });
  }, [flags]);

  const filteredGroups = useMemo(
    () =>
      sortedGroups.filter((group) =>
        group.name.toLowerCase().includes(groupSearch.toLowerCase())
      ),
    [sortedGroups, groupSearch]
  );

  const filteredFlags = useMemo(
    () =>
      sortedFlags.filter((flag) =>
        flag.name.toLowerCase().includes(flagSearch.toLowerCase())
      ),
    [sortedFlags, flagSearch]
  );

  const onGenerateLesson = useCallback(async () => {
    try {
      const result = await generateLessonAsync(conceptId);
      return result.data.lesson;
    } catch (error) {
      console.error("Failed to generate lesson:", error);
      toast.error("Failed to generate lesson");
      throw error;
    }
  }, [generateLessonAsync, conceptId]);

  // State for inline editing of name
  const [isEditingName, setIsEditingName] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [isEditingSubtitle, setIsEditingSubtitle] = useState(false);
  const subtitleInputRef = useRef<HTMLInputElement>(null);

  const [isEditingShortDescription, setIsEditingShortDescription] =
    useState(false);
  const shortDescriptionInputRef = useRef<HTMLTextAreaElement>(null);

  const [generatedContent, setGeneratedContent] = useState<string | null>(null);

  // Confirmation dialog states
  const [showOverwriteDialog, setShowOverwriteDialog] = useState(false);
  const [pendingGeneration, setPendingGeneration] = useState<
    (() => Promise<void>) | null
  >(null);

  // Save confirmation dialog for version history
  const [showSaveConfirmDialog, setShowSaveConfirmDialog] = useState(false);

  // Generated content management
  const [hasUnappliedGeneration, setHasUnappliedGeneration] = useState(false);

  // Diff viewer state
  const [showDiffViewer, setShowDiffViewer] = useState(false);

  // Version history state
  const [selectedVersionId, setSelectedVersionId] = useState<
    number | undefined
  >();
  const [viewingVersionContent, setViewingVersionContent] = useState<
    string | null
  >(null);

  // Ref to prevent setting unsaved changes during programmatic content updates
  const isProgrammaticUpdateRef = useRef(false);

  const handleEditorChange = (_event: unknown, editor: ClassicEditor) => {
    const data = editor.getData();
    setContent(data);
  };

  const handleEditorReady = (editor: ClassicEditor) => {
    const wordCountPlugin = editor.plugins.get("WordCount");
    if (wordCountPlugin) {
      setWordCount(wordCountPlugin.words);
      wordCountPlugin.on(
        "update",
        (_evt: unknown, stats: { words: number }) => {
          setWordCount(stats.words);
        }
      );
    }
  };

  // Handlers for inline name editing
  const handleNameClick = () => {
    setIsEditingName(true);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
  };

  const handleNameBlur = () => {
    setIsEditingName(false);
    // Optionally trigger save on blur if needed, for now we rely on the save button
  };

  // Handlers for inline subtitle editing
  const handleSubtitleClick = () => {
    setIsEditingSubtitle(true);
  };

  const handleSubtitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubtitle(e.target.value);
  };

  const handleSubtitleBlur = () => {
    setIsEditingSubtitle(false);
  };

  // Handlers for inline short description editing
  const handleShortDescriptionClick = () => {
    setIsEditingShortDescription(true);
  };

  const handleShortDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setShortDescription(e.target.value);
  };

  const handleShortDescriptionBlur = () => {
    setIsEditingShortDescription(false);
  };

  // Focus the input when editing starts
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [isEditingName]);

  // Focus the subtitle input when editing starts
  useEffect(() => {
    if (isEditingSubtitle && subtitleInputRef.current) {
      subtitleInputRef.current.focus();
    }
  }, [isEditingSubtitle]);

  // Focus the short description input when editing starts
  useEffect(() => {
    if (isEditingShortDescription && shortDescriptionInputRef.current) {
      shortDescriptionInputRef.current.focus();
    }
  }, [isEditingShortDescription]);

  // Handler for description change
  const handleDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setPromptContext(e.target.value);
  };

  // Enhanced save function with error handling and retry logic
  const handleSave = useCallback(async () => {
    if (isSavingConcept) return; // Prevent duplicate saves

    try {
      await saveConceptAsync({
        conceptId: conceptId,
        data: {
          name,
          subtitle,
          short_description,
          prompt_context,
          lesson: content,
        },
      });

      setLastSaved(new Date());

      // If version history is open, reset selection so auto-select picks up the new latest version
      if (isVersionHistoryOpen) {
        setSelectedVersionId(undefined);
        setViewingVersionContent(null);
      }
    } catch (error) {
      console.error("Failed to save content", error);
    }
  }, [
    content,
    name,
    subtitle,
    short_description,
    prompt_context,
    conceptId,
    isSavingConcept,
    saveConceptAsync,
    isVersionHistoryOpen,
  ]);

  // handle concept group change
  const handleGroupChange = useCallback(
    async (groupId: string | null) => {
      try {
        await updateConceptGroupAsync({
          conceptId: conceptId,
          groupId: groupId,
        });
        setSelectedGroupId(groupId ?? "ungrouped");
      } catch (error) {
        console.error("Failed to update concept group", error);
      }
    },
    [conceptId, updateConceptGroupAsync, setSelectedGroupId]
  );

  // handle concept flag change
  const handleFlagChange = useCallback(
    async (flagId: string | null) => {
      try {
        await updateConceptFlagAsync({
          conceptId: conceptId,
          flagId: flagId,
        });
      } catch (error) {
        console.error("Failed to update concept flag", error);
      }
    },
    [conceptId, updateConceptFlagAsync]
  );

  // Helper function to reload latest content and close version history
  const reloadLatestAndClose = useCallback(async () => {
    setIsVersionHistoryOpen(false);
    setSelectedVersionId(undefined);
    setViewingVersionContent(null);

    // Reload the latest content from server when closing
    try {
      const response = await refetchLatestConcept();
      const latestConcept = response.data?.data;
      if (latestConcept) {
        // Prevent editor change handler from setting unsaved changes
        isProgrammaticUpdateRef.current = true;
        setName(latestConcept.name || "");
        setSubtitle(latestConcept.subtitle || "");
        setShortDescription(latestConcept.short_description || "");
        setPromptContext(latestConcept.prompt_context || "");
        setContent(latestConcept.lesson || "");
        // Reset the flag after a longer delay to allow CKEditor to process the change
        setTimeout(() => {
          isProgrammaticUpdateRef.current = false;
        }, 200);
      }
    } catch (error) {
      console.error("Failed to reload latest concept:", error);
    }
  }, [refetchLatestConcept]);

  // Version history handlers
  const handleVersionHistoryToggle = useCallback(() => {
    const newIsOpen = !isVersionHistoryOpen;
    if (newIsOpen) {
      // Check for unsaved changes before opening version history
      if (hasUnsavedChanges) {
        setShowSaveConfirmDialog(true);
        return;
      }
      setIsVersionHistoryOpen(true);
    } else {
      reloadLatestAndClose();
    }
  }, [isVersionHistoryOpen, hasUnsavedChanges, reloadLatestAndClose]);

  // Save confirmation dialog handlers for version history
  const handleSaveAndOpenVersionHistory = useCallback(async () => {
    setShowSaveConfirmDialog(false);
    try {
      await handleSave();
      // After successful save, open version history
      setIsVersionHistoryOpen(true);

      setTimeout(() => {
        setSelectedVersionId(undefined);
      }, 100);
    } catch (error) {
      console.error("Failed to save before opening version history:", error);
    }
  }, [handleSave]);

  const handleDiscardAndOpenVersionHistory = useCallback(() => {
    setShowSaveConfirmDialog(false);
    // Reset to original content and open version history
    setIsVersionHistoryOpen(true);
  }, []);

  const handleCancelVersionHistory = useCallback(() => {
    setShowSaveConfirmDialog(false);
  }, []);

  const handleVersionSelect = useCallback((version: ConceptVersionRead) => {
    setSelectedVersionId(version.version_id);
    // Load the version content for viewing
    setViewingVersionContent(version.lesson);
  }, []);

  const handleRestoreVersion = useCallback(
    async (version: ConceptVersionRead) => {
      try {
        await saveConceptAsync({
          conceptId: conceptId,
          data: {
            name: version.name,
            subtitle: version.subtitle || "",
            short_description: version.short_description || "",
            prompt_context: version.prompt_context || "",
            lesson: version.lesson,
          },
        });

        // Update local state with restored content
        // Prevent editor change handler from setting unsaved changes
        isProgrammaticUpdateRef.current = true;
        setName(version.name);
        setSubtitle(version.subtitle || "");
        setShortDescription(version.short_description || "");
        setPromptContext(version.prompt_context || "");
        setContent(version.lesson);
        setViewingVersionContent(null);
        // Reset the flag after a longer delay to allow CKEditor to process the change
        setTimeout(() => {
          isProgrammaticUpdateRef.current = false;
        }, 200);

        // Reset version selection to show latest version in sidebar
        // Add a small delay to allow the versions query to refetch and update
        setTimeout(() => {
          setSelectedVersionId(undefined);
        }, 100);

        toast.success(`Restored version ${version.version_id} as new version`);
      } catch (error) {
        console.error("Failed to restore version:", error);
        toast.error("Failed to restore version");
      }
    },
    [saveConceptAsync, conceptId]
  );

  const handleVersionHistoryClose = reloadLatestAndClose;

  // Core AI generation function (stores generated content, doesn't apply immediately)
  const performAIGeneration = useCallback(async () => {
    try {
      const generatedLesson = await onGenerateLesson();
      setGeneratedContent(generatedLesson);

      // For empty content, apply immediately since there's nothing to overwrite
      const hasExistingContent = content.trim().length > 0;
      if (!hasExistingContent) {
        setContent(generatedLesson);
        setHasUnappliedGeneration(false);
      } else {
        // For existing content, store the generated content but don't apply it
        // The user will need to explicitly choose to apply it
        setHasUnappliedGeneration(true);
      }
    } catch (error) {
      console.error("Failed to generate lesson", error);
    }
  }, [onGenerateLesson, content]);

  // AI Lesson Generation functionality with confirmation dialog
  const handleGenerateLessonClick = useCallback(async () => {
    if (!onGenerateLesson) return;

    // Check if content already exists and is not empty
    const hasExistingContent = content.trim().length > 0;

    if (hasExistingContent) {
      // Show confirmation dialog and store the generation function
      setPendingGeneration(() => performAIGeneration);
      setShowOverwriteDialog(true);
      return;
    }

    // No existing content, proceed directly with generation
    await performAIGeneration();
  }, [content, performAIGeneration, onGenerateLesson]);

  // Confirmation dialog handlers
  const handleOverwriteConfirm = useCallback(async () => {
    if (pendingGeneration) {
      await pendingGeneration();
    }
    setShowOverwriteDialog(false);
    setPendingGeneration(null);
  }, [pendingGeneration]);

  const handleViewDifferences = useCallback(() => {
    setShowOverwriteDialog(false);
    setShowDiffViewer(true);
  }, []);

  const handleOverwriteCancel = useCallback(() => {
    setShowOverwriteDialog(false);
    setPendingGeneration(null);
  }, []);

  // Apply generated content to editor
  const applyGeneratedContent = useCallback(() => {
    if (generatedContent) {
      setContent(generatedContent);
      setHasUnappliedGeneration(false);
      setShowDiffViewer(false);
      setPendingGeneration(null);
    }
  }, [generatedContent]);

  // Discard generated content
  const discardGeneratedContent = useCallback(() => {
    setHasUnappliedGeneration(false);
  }, []);

  // Copy HTML content to clipboard
  const copyHtmlToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      // You could add a toast notification here if you have one
      console.log("HTML content copied to clipboard");
    } catch (err) {
      console.error("Failed to copy HTML content:", err);
      // Fallback: create a temporary textarea
      const textarea = document.createElement("textarea");
      textarea.value = content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
  }, [content]);

  // Paste HTML to editor
  const pasteHtmlToEditor = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      setContent(clipboardText);
    } catch (error) {
      console.error("Failed to read clipboard:", error);
    }
  };

  // Download HTML content as file
  const downloadHtmlFile = useCallback(() => {
    const blob = new Blob([content], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `concept-${conceptId || "content"}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [content, conceptId]);

  // Diff viewer handlers
  const handleDiffViewerClose = useCallback(() => {
    setShowDiffViewer(false);
    setPendingGeneration(null);
  }, []);

  // Keyboard shortcut handler for Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        event.preventDefault();
        if (hasUnsavedChanges) {
          handleSave();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleSave, hasUnsavedChanges]);
  // Helper function to get save status icon and text
  const getSaveStatusDisplay = () => {
    if (isSavingConcept) {
      return {
        icon: <LoadingSpinner size="sm" className="mr-1" />,
        text: "Saving...",
        variant: "secondary" as const,
      };
    }
    if (isSaveConceptError) {
      return {
        icon: <AlertCircle className="h-3 w-3 mr-1 text-red-600" />,
        text: "Save Failed",
        variant: "destructive" as const,
      };
    }
    return null;
  };

  // Helper function to get AI generation status display
  const getAIGenerationStatusDisplay = () => {
    switch (generateLessonStatus) {
      case "pending":
        return {
          icon: <LoadingSpinner size="sm" className="mr-1" />,
          text: "Generating...",
          variant: "secondary" as const,
        };
      case "success":
        return {
          icon: <CheckCircle className="h-3 w-3 mr-1 text-green-600" />,
          text: "Generated",
          variant: "outline" as const,
        };
      case "error":
        return {
          icon: <AlertCircle className="h-3 w-3 mr-1 text-red-600" />,
          text: "Generation Failed",
          variant: "destructive" as const,
        };
      default:
        return null;
    }
  };

  const statusDisplay = getSaveStatusDisplay();
  const aiGenerationStatusDisplay = getAIGenerationStatusDisplay();

  const titleClassName =
    "text-lg md:text-2xl font-bold cursor-pointer hover:bg-accent/50 rounded px-2 py-1 transition-colors truncate max-w-xl";

  const subtitleClassName =
    "text-sm md:text-base font-medium cursor-pointer hover:bg-accent/50 rounded px-2 py-1 transition-colors truncate max-w-xl text-muted-foreground";

  const shortDescriptionClassName =
    "w-full px-2 py-1 text-sm text-gray-600 border border-gray-300 rounded resize-none";

  // Get the content to display in the editor
  const editorContent =
    viewingVersionContent !== null ? viewingVersionContent : content;

  // Fetch versions for displaying version content
  const { data: versionsResult } = useLearningConceptVersions(conceptId);
  const versions = versionsResult?.data || [];

  // Get version content for title and description when viewing older versions
  const selectedVersion =
    viewingVersionContent !== null && selectedVersionId !== undefined
      ? versions.find(
          (v: ConceptVersionRead) => v.version_id === selectedVersionId
        )
      : null;
  const isViewingOldVersion = selectedVersionId !== undefined;

  const displayName = isViewingOldVersion ? selectedVersion?.name ?? "" : name;
  const displaySubtitle = isViewingOldVersion
    ? selectedVersion?.subtitle ?? ""
    : subtitle;
  const displayShortDescription = isViewingOldVersion
    ? selectedVersion?.short_description ?? ""
    : short_description;
  const displayDescription = isViewingOldVersion
    ? selectedVersion?.prompt_context ?? ""
    : prompt_context;

  const handleDeleteConcept = async () => {
    try {
      await deleteConcept({
        conceptId: concept.id,
        projectId: concept.project_id,
      });

      toast.success("Concept deleted successfully.");
      navigate({
        to: "/concept-projects/$projectId",
        params: { projectId: concept.project_id },
        search: {},
        ignoreBlocker: true,
      });
    } catch (error) {
      toast.error("Failed to delete concept.");
      console.error(error);
    } finally {
      setShowDeleteConfirmDialog(false);
    }
  };

  return (
    <div className="relative">
      <div
        className={cn(
          "flex flex-col space-y-4",
          isVersionHistoryOpen && "mr-80"
        )}
      >
        {/* Read-only mode banner */}
        {isReadOnlyMode && viewingVersionContent !== null && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center text-blue-800 text-sm">
                <Eye className="h-4 w-4 mr-2" />
                <span className="font-medium">
                  Viewing version {selectedVersionId} in read-only mode
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {/* Restore button for older versions */}
                {selectedVersionId !== undefined &&
                  versions.length > 0 &&
                  selectedVersionId !==
                    versions.sort(
                      (a, b) =>
                        new Date(b.created_at).getTime() -
                        new Date(a.created_at).getTime()
                    )[0]?.version_id && (
                    <Button
                      onClick={() => {
                        const selectedVersion = versions.find(
                          (v: ConceptVersionRead) =>
                            v.version_id === selectedVersionId
                        );
                        if (selectedVersion) {
                          handleRestoreVersion(selectedVersion);
                        }
                      }}
                      size="sm"
                      className="h-7 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Restore Version
                    </Button>
                  )}
                <Button
                  onClick={handleVersionHistoryClose}
                  variant="outline"
                  size="sm"
                  className="h-7 text-blue-700 border-blue-300 hover:bg-blue-100"
                >
                  Exit View Mode
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Title field */}
        <div className="flex justify-between">
          <div className="flex items-center gap-3">
            {isEditingName ? (
              <input
                ref={nameInputRef}
                value={displayName}
                onChange={handleNameChange}
                onBlur={handleNameBlur}
                disabled={isReadOnlyMode}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleNameBlur();
                  }
                }}
                className={titleClassName}
              />
            ) : (
              <h1
                className={titleClassName}
                onClick={isReadOnlyMode ? undefined : handleNameClick}
              >
                {displayName || "Untitled Concept"}
              </h1>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Group Dropdown */}
            <DropdownMenu
              onOpenChange={(isOpen) => {
                if (!isOpen) {
                  setGroupSearch("");
                }
              }}
            >
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={isUpdatingConceptGroup || isReadOnlyMode}
                >
                  <LayoutGrid className="h-4 w-4 mr-2" />
                  {selectedGroup ? selectedGroup.name : "Select Group"}
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="p-2">
                  <Input
                    placeholder="Search groups..."
                    value={groupSearch}
                    onChange={(e) => setGroupSearch(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
                <DropdownMenuSeparator />
                {selectedGroup && (
                  <>
                    <DropdownMenuItem
                      key="clear-group"
                      onSelect={() => handleGroupChange(null)}
                      className="flex items-center justify-between text-red-600"
                    >
                      Clear group
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {filteredGroups.length === 0 && (
                  <DropdownMenuItem disabled className="justify-center">
                    No groups found.
                  </DropdownMenuItem>
                )}
                {filteredGroups.map((group) => (
                  <DropdownMenuItem
                    key={group.id}
                    onSelect={() => handleGroupChange(group.id)}
                    className="flex items-center justify-between"
                  >
                    {group.name}
                    {selectedGroup?.id === group.id && (
                      <Check className="h-4 w-4" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Flag Dropdown */}
            <DropdownMenu
              onOpenChange={(isOpen) => {
                if (!isOpen) {
                  setFlagSearch("");
                }
              }}
            >
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={isUpdatingConceptFlag || isReadOnlyMode}
                >
                  <Flag className="h-4 w-4 mr-2" />
                  {selectedFlag?.name ?? "Select Flag"}
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="p-2">
                  <Input
                    placeholder="Search flags..."
                    value={flagSearch}
                    onChange={(e) => setFlagSearch(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
                <DropdownMenuSeparator />
                {selectedFlag && (
                  <>
                    <DropdownMenuItem
                      key="clear-flag"
                      onSelect={() => handleFlagChange(null)}
                      className="flex items-center justify-between text-red-600"
                    >
                      Clear flag
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {filteredFlags.length === 0 && flagSearch.trim() !== "" && (
                  <DropdownMenuItem disabled className="justify-center">
                    No flags found.
                  </DropdownMenuItem>
                )}
                {(() => {
                  const predefinedFlags = ["IN PROGRESS", "CHECK", "DONE"];
                  const predefinedFiltered = filteredFlags.filter((flag) =>
                    predefinedFlags.includes(flag.name)
                  );
                  const customFiltered = filteredFlags.filter(
                    (flag) => !predefinedFlags.includes(flag.name)
                  );

                  return (
                    <>
                      {predefinedFiltered.length > 0 && (
                        <>
                          <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">
                            Predefined Flags
                          </DropdownMenuLabel>
                          {predefinedFiltered.map((flag) => (
                            <DropdownMenuItem
                              key={flag.id}
                              onSelect={() => {
                                setFlagSearch("");
                                handleFlagChange(flag.id);
                              }}
                              className="flex items-center justify-between"
                            >
                              {flag.name}
                              {selectedFlag?.id === flag.id && (
                                <Check className="h-4 w-4" />
                              )}
                            </DropdownMenuItem>
                          ))}
                          {customFiltered.length > 0 && (
                            <DropdownMenuSeparator />
                          )}
                        </>
                      )}

                      {customFiltered.length > 0 && (
                        <>
                          <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">
                            Custom Flags
                          </DropdownMenuLabel>
                          {customFiltered.map((flag) => (
                            <DropdownMenuItem
                              key={flag.id}
                              onSelect={() => {
                                setFlagSearch("");
                                handleFlagChange(flag.id);
                              }}
                              className="flex items-center justify-between"
                            >
                              {flag.name}
                              {selectedFlag?.id === flag.id && (
                                <Check className="h-4 w-4" />
                              )}
                            </DropdownMenuItem>
                          ))}
                        </>
                      )}
                    </>
                  );
                })()}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              onClick={handleVersionHistoryToggle}
              variant="outline"
              size="sm"
              className="h-8"
              title="Toggle version history"
            >
              <History className="h-4 w-4 mr-2" />
              Version History
            </Button>

            {/* Enhanced save button with better states */}
            <Button
              onClick={() => handleSave()}
              disabled={isSavingConcept || !hasUnsavedChanges || isReadOnlyMode}
              size="sm"
              className="h-8"
            >
              {isSavingConcept ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save
            </Button>

            {/* Enhanced status indicators */}
            {hasUnsavedChanges &&
              !isSavingConcept &&
              viewingVersionContent === null && (
                <Badge variant="destructive" className="text-xs">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Unsaved
                </Badge>
              )}

            {statusDisplay && (
              <Badge variant={statusDisplay.variant} className="text-xs">
                {statusDisplay.icon}
                {statusDisplay.text}
              </Badge>
            )}

            {aiGenerationStatusDisplay && (
              <Badge
                variant={aiGenerationStatusDisplay.variant}
                className="text-xs"
              >
                {aiGenerationStatusDisplay.icon}
                {aiGenerationStatusDisplay.text}
              </Badge>
            )}

            {lastSaved && isSaveConceptSuccess && !hasUnsavedChanges && (
              <Badge variant="outline" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                Saved {lastSaved.toLocaleTimeString()}
              </Badge>
            )}

            {isUpdateConceptGroupError && (
              <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-md p-3 mt-2">
                <div className="flex items-center text-red-800 text-sm">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  <span>
                    {updateConceptGroupError?.message ||
                      "Failed to update group"}
                  </span>
                </div>
              </div>
            )}

            {isUpdateConceptFlagError && (
              <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-md p-3 mt-2">
                <div className="flex items-center text-red-800 text-sm">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  <span>
                    {updateConceptFlagError?.message || "Failed to update flag"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Subtitle field */}
        <div className="flex justify-start -mt-2">
          <div className="flex items-center gap-3">
            {isEditingSubtitle ? (
              <input
                ref={subtitleInputRef}
                value={displaySubtitle}
                onChange={handleSubtitleChange}
                onBlur={handleSubtitleBlur}
                disabled={isReadOnlyMode}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSubtitleBlur();
                  }
                }}
                className={subtitleClassName}
                placeholder="Enter subtitle..."
              />
            ) : (
              <h2
                className={subtitleClassName}
                onClick={isReadOnlyMode ? undefined : handleSubtitleClick}
              >
                {displaySubtitle || "Click to add subtitle..."}
              </h2>
            )}
          </div>
        </div>

        {/* Short Description field */}
        <div className="mt-2 grid gap-2">
          <h3
            className="pl-2 font-semibold cursor-help text-sm md:text-base"
            title="A brief summary or overview of this concept."
          >
            Short Description
          </h3>
          {isEditingShortDescription ? (
            <textarea
              ref={shortDescriptionInputRef}
              value={displayShortDescription}
              onChange={handleShortDescriptionChange}
              onBlur={handleShortDescriptionBlur}
              disabled={isReadOnlyMode}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.ctrlKey) {
                  handleShortDescriptionBlur();
                }
              }}
              className={shortDescriptionClassName}
              rows={2}
              placeholder="Enter short description..."
            />
          ) : (
            <p
              onClick={isReadOnlyMode ? undefined : handleShortDescriptionClick}
              className="text-sm text-gray-600 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded min-h-[2.5rem] flex items-center border border-transparent hover:border-gray-200 transition-colors"
            >
              {displayShortDescription || "Click to add short description..."}
            </p>
          )}
        </div>

        {/* Description field */}
        <Card className="flex-shrink-0 px-0">
          <CardContent>
            <div className="grid gap-2">
              <h3
                className="font-semibold cursor-help text-sm md:text-base"
                title="A prompt or context that guides the AI when generating lesson content. This helps ensure the generated content aligns with your teaching goals and style."
              >
                Lesson Prompt
              </h3>
              <Textarea
                id="concept-description"
                value={displayDescription}
                onChange={handleDescriptionChange}
                disabled={isReadOnlyMode}
                placeholder="Enter a brief prompt for this concept..."
                className={cn(
                  "text-sm",
                  containsArabic(displayDescription) && "text-right !text-base"
                )}
                rows={2}
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-4 gap-2">
              <div className="text-xs text-muted-foreground">
                {displayDescription.length} characters
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Words linked section */}
        <LinkedWords
          projectType="concept"
          conceptId={conceptId}
          initialLinkedWords={concept.linked_words}
        />

        {/* Enhanced save error display with retry */}
        {isSaveConceptError && (
          <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-md p-3 mt-2">
            <div className="flex items-center text-red-800 text-sm">
              <AlertCircle className="h-4 w-4 mr-2" />
              <span>{saveConceptError.message}</span>
            </div>
            <Button
              onClick={() => handleSave()}
              variant="outline"
              size="sm"
              className="h-7 text-red-700 border-red-300 hover:bg-red-100"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          </div>
        )}

        {/* AI Generation error display */}
        {isGenerateLessonError && (
          <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-md p-3 mt-2">
            <div className="flex items-center text-red-800 text-sm">
              <AlertCircle className="h-4 w-4 mr-2" />
              <span>{generateLessonError.message}</span>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleGenerateLessonClick}
                variant="outline"
                size="sm"
                className="h-7 text-red-700 border-red-300 hover:bg-red-100"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* AI Generation progress display */}
        {isGeneratingLesson && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mt-2">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center text-blue-800 text-sm">
                <LoadingSpinner size="sm" className="mr-2" />
                <span className="font-medium">Generating AI lesson...</span>
              </div>
            </div>
          </div>
        )}

        {/* Generated content available for review */}
        {hasUnappliedGeneration && generatedContent && (
          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-md p-3 mt-2">
            <div className="flex items-center text-blue-800 text-sm">
              <Sparkles className="h-4 w-4 mr-2" />
              <div>
                <span className="font-medium">
                  AI lesson generated successfully!
                </span>
                <div className="text-xs text-blue-600 mt-1">
                  {generatedContent.length} characters • Review and apply when
                  ready
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={discardGeneratedContent}
                variant="outline"
                size="sm"
                className="h-7 text-blue-700 border-blue-300 hover:bg-blue-100"
              >
                Discard
              </Button>
              <Button
                onClick={() => setShowDiffViewer(true)}
                variant="outline"
                size="sm"
                className="h-7 text-blue-700 border-blue-300 hover:bg-blue-100"
              >
                <Eye className="h-3 w-3 mr-1" />
                View Differences
              </Button>
              <Button
                onClick={applyGeneratedContent}
                size="sm"
                className="h-7 bg-blue-600 hover:bg-blue-700 text-white"
              >
                Apply Content
              </Button>
            </div>
          </div>
        )}

        {/* Primary actions row */}
        <div className="flex items-center gap-2 flex-wrap justify-between mb-3">
          <h3
            className="font-semibold cursor-help text-sm md:text-base"
            title="The main educational content for this concept. You can write it manually, generate it with AI, or paste HTML content from other sources."
          >
            Lesson Content
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Generate Lesson with AI button */}

            <Button
              onClick={handleGenerateLessonClick}
              disabled={isGeneratingLesson || isReadOnlyMode}
              variant="outline"
              size="sm"
              className="h-8"
            >
              {isGeneratingLesson ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              Generate
            </Button>

            {/* HTML Export/Copy buttons */}
            <Button
              onClick={copyHtmlToClipboard}
              variant="outline"
              size="sm"
              className="h-8"
              title="Copy HTML to clipboard"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy
            </Button>

            <Button
              onClick={pasteHtmlToEditor}
              variant="outline"
              size="sm"
              className="h-8"
              title="Paste HTML to lesson editor"
            >
              <ClipboardPaste className="h-4 w-4 mr-2" />
              Paste HTML
            </Button>
            <Button
              onClick={downloadHtmlFile}
              variant="outline"
              size="sm"
              className="h-8"
              title="Download HTML file"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>

        <div
          className={cn(
            "concept-editor-container",
            "prose dark:prose-invert",
            "formatted"
          )}
        >
          <CKEditor
            editor={ClassicEditor}
            config={editorConfiguration}
            data={editorContent}
            disabled={isReadOnlyMode}
            onReady={handleEditorReady}
            onChange={handleEditorChange}
          />
        </div>
        <Badge variant="secondary" className="text-xs w-fit">
          <FileText className="h-3 w-3 mr-1" />
          {wordCount} words
        </Badge>
        <div className="mt-1 pt-4 border-t flex justify-end">
          <Button
            variant="destructive"
            className="bg-black hover:bg-gray-800 text-white"
            onClick={() => setShowDeleteConfirmDialog(true)}
            disabled={isDeletingConcept}
          >
            {isDeletingConcept ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Delete Concept
          </Button>
        </div>

        {/* AI Generation Confirmation Dialog */}
        <Dialog
          open={showOverwriteDialog}
          onOpenChange={setShowOverwriteDialog}
        >
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Overwrite Existing Content?</DialogTitle>
              <DialogDescription>
                This concept already contains content ({content.trim().length}{" "}
                characters).
                <br />
                <br />
                Generate a new AI lesson? You can review it before applying.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={handleOverwriteCancel}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={handleViewDifferences}
                className="w-full sm:w-auto"
                disabled={!generatedContent}
              >
                View Differences
              </Button>
              <Button
                onClick={handleOverwriteConfirm}
                className="w-full sm:w-auto"
                disabled={isGeneratingLesson}
              >
                {isGeneratingLesson ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    Generating...
                  </>
                ) : (
                  "Generate Lesson"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Save Confirmation Dialog for Version History */}
        <Dialog
          open={showSaveConfirmDialog}
          onOpenChange={setShowSaveConfirmDialog}
        >
          <DialogContent className="gap-6 max-w-md">
            <DialogHeader>
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-50">
                  <CheckCircle className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1 pt-1">
                  <DialogTitle className="text-lg font-semibold text-gray-900">
                    Save Changes
                  </DialogTitle>
                  <DialogDescription className="mt-2 text-sm text-gray-600">
                    You have unsaved changes. Would you like to save them before
                    opening version history? If you don't save, your changes
                    will be lost when you view older versions.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelVersionHistory}
                disabled={isSavingConcept}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleDiscardAndOpenVersionHistory}
                disabled={isSavingConcept}
                className="w-full sm:w-auto"
              >
                Discard Changes & Continue
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={handleSaveAndOpenVersionHistory}
                disabled={isSavingConcept}
                className="w-full sm:w-auto"
              >
                {isSavingConcept ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Saving...
                  </div>
                ) : (
                  "Save"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Diff Viewer Component */}
        {generatedContent && showDiffViewer && (
          <DiffViewer
            originalContent={content}
            generatedContent={generatedContent}
            isOpen={showDiffViewer}
            onClose={handleDiffViewerClose}
            onAcceptNewLesson={applyGeneratedContent}
          />
        )}

        {/* Version History Sidebar */}
        {isVersionHistoryOpen && (
          <VersionHistorySidebar
            conceptId={conceptId}
            onClose={handleVersionHistoryClose}
            onSelectVersion={handleVersionSelect}
            selectedVersionId={selectedVersionId}
          />
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteConfirmDialog}
        onOpenChange={setShowDeleteConfirmDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Are you absolutely sure?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete the
              concept and all of its versions.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirmDialog(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConcept}
              disabled={isDeletingConcept}
            >
              {isDeletingConcept ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Blocker Confirmation Dialog */}
      <Dialog
        open={status === "blocked"}
        onOpenChange={(isOpen) => !isOpen && reset?.()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes. Are you sure you want to leave this
              page? Your changes will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={reset}>
              Stay
            </Button>
            <Button onClick={proceed}>Leave</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
