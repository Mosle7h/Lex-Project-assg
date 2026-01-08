import type { ReactNode } from "react";
// import { useWorkspaceStore } from "@/store/workspaceStore";

interface SplitViewProps {
  children: ReactNode;
}

const SplitView: React.FC<SplitViewProps> = ({ children }) => {
  // const { split } = useWorkspaceStore();

  // For now, always render single view since split functionality isn't implemented
  return <div className="p-4">{children}</div>;

  // TODO: Implement proper split view with different content for each pane
  // if (!split) return <div className="p-4">{children}</div>;
  //
  // return (
  //   <div className="flex w-full h-full">
  //     <div className="flex-1 border-r p-4 overflow-auto">{children}</div>
  //     <div className="flex-1 p-4 overflow-auto">{/* Different content for right pane */}</div>
  //   </div>
  // );
};

export default SplitView;
