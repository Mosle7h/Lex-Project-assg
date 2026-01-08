// import { ConceptEditorComponent } from "./ConceptEditor";
// import SplitView from "./SplitView";
// import TabManager from "./TabManager";
import { ProjectHeader } from "./ProjectHeader";
import { SearchBar } from "./SearchBar";
import { ConceptGroupItem } from "./ConceptGroupItem";
import { HierarchicalConceptList } from "./HierarchicalConceptList";
import { SimpleConceptList } from "./SimpleConceptList";
import { DraggableConceptItem } from "./DraggableConceptItem";
import { DroppableConceptGroup } from "./DroppableConceptGroup";
import { LevelList } from "./LevelList";
import { LinkedWords } from "./LinkedWords";
import FunctionConceptAssociations from "./FunctionConceptAssociations";
import { SimpleSentenceList } from "./SimpleSentenceList";
import { SentenceEditor } from "./SentenceEditor";
import { AdvancedSentenceSearch } from "./AdvancedSentenceSearch";
import SentenceFlagFilterDropdown from "./SentenceFlagFilterDropDown";
// import { useWorkspaceStore } from "@/store/workspaceStore";

// const Workspace = () => {
//   const { activeTab } = useWorkspaceStore();

//   return (
//     <div className="flex flex-col h-full">
//       <TabManager />
//       {activeTab ? (
//         <SplitView>
//           <ConceptEditorComponent conceptId={activeTab} />
//         </SplitView>
//       ) : (
//         <div className="flex-1 flex items-center justify-center text-muted-foreground">
//           Open a concept to start editing.
//         </div>
//       )}
//     </div>
//   );
// };

// export default Workspace;
export {
  ProjectHeader,
  SearchBar,
  ConceptGroupItem,
  HierarchicalConceptList,
  SimpleConceptList,
  LevelList,
  DraggableConceptItem,
  DroppableConceptGroup,
  FunctionConceptAssociations,
  LinkedWords,
  SimpleSentenceList,
  SentenceEditor,
  AdvancedSentenceSearch,
  SentenceFlagFilterDropdown,
};
