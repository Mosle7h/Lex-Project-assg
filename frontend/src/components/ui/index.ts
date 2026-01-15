// ========== Shadcn/UI Base Components ==========
export { Button } from "./button";
export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";
export * from "./LexiconProjectCard";
export { Input } from "./input";
export { Textarea } from "./textarea";
export {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "./navigation-menu";
export { Badge } from "./badge";
export { Separator } from "./separator";
export { ScrollArea } from "./scroll-area";
export { Skeleton } from "./skeleton";
export {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./accordion";

// ========== Custom UI Components ==========
// Search and Input Components
export { SearchBar, type SearchBarProps } from "./search-bar";

// Action Components
export {
  ActionButton,
  PrimaryActionButton,
  SecondaryActionButton,
  DestructiveActionButton,
  GhostActionButton,
  type ActionButtonProps,
} from "./action-button";

// Loading Components
export {
  LoadingSpinner,
  PageLoadingSpinner,
  ButtonLoadingSpinner,
  InlineLoadingSpinner,
  type LoadingSpinnerProps,
} from "./loading-spinner";

// Dialog Components
export {
  ConfirmDialog,
  DeleteConfirmDialog,
  SaveConfirmDialog,
  WarningConfirmDialog,
  type ConfirmDialogProps,
} from "./confirm-dialog";

export { CreateConceptProjectModal } from "./CreateConceptProjectModal";
export { CreatePhraseProjectModal } from "./CreatePhraseProjectModal";
export { CreateSentenceProjectModal } from "./CreateSentenceProjectModal";
export { CreateFunctionProjectModal } from "./CreateFunctionProjectModal";
export { EditConceptProjectModal } from "./EditConceptProjectModal";
export { EditFunctionProjectModal } from "./EditFunctionProjectModal";
export { EditPhraseProjectModal } from "./EditPhraseProjectModal";
export { EditSentenceProjectModal } from "./EditSentenceProjectModal";
export { ManageConceptGroupsModal } from "./ManageConceptGroupsModal";
export { ManagePhraseGroupsModal } from "./ManagePhraseGroupsModal";
export { ManageConceptFlagsModal } from "./ManageConceptFlagsModal";
export { ManagePhraseFlagsModal } from "./ManagePhraseFlagsModal";
export { ManageSentenceFlagsModal } from "./ManageSentenceFlagsModal";
export { ManageFunctionLevelsModal } from "./ManageFunctionLevelsModal";
export { ConceptProjectCard } from "./ConceptProjectCard";
export { FunctionProjectCard } from "./FunctionProjectCard";
export { PhraseProjectCard } from "./PhraseProjectCard";
export { SentenceProjectCard } from "./SentenceProjectCard";
export { EditableField } from "./editable-field";
export { CreatePhraseModal } from "./CreatePhraseModal";

// Loading and Error Components
export {
  ProjectCardSkeleton,
  ProjectListSkeleton,
} from "./ProjectCardSkeleton";

export {
  ErrorState,
  NetworkErrorState,
  ServerErrorState,
  NotFoundErrorState,
} from "./ErrorState";

export { ProjectListingLayout } from "./ProjectListingLayout";

// Navigation Components
export {
  BackButton,
  BackToHomeButton,
  BackArrowButton,
  BackLinkButton,
  type BackButtonProps,
} from "./back-button";

// Error Handling
export {
  ErrorBoundary,
  ErrorBoundaryWrapper,
  default as ErrorBoundaryDefault,
} from "./error-boundary";

// ========== Re-exports for convenience ==========

// Utility type for common component props
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

export * from "./textarea";
export * from "./label";
export * from "./select";
export * from "./CreateConceptModal";
