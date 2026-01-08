import { useWorkspaceStore } from "@/store/workspaceStore";
import { XIcon } from "lucide-react";

const TabManager = () => {
  const { openTabs, activeTab, setActive, closeTab, toggleSplit, split } =
    useWorkspaceStore();

  return (
    <div className="border-b bg-muted/30">
      <div className="flex items-center overflow-x-auto">
        {openTabs.map((tabId) => (
          <button
            key={tabId}
            className={`flex items-center px-3 py-2 text-sm border-r hover:bg-muted/50 ${
              activeTab === tabId ? "bg-white" : ""
            }`}
            onClick={() => setActive(tabId)}
          >
            <span className="mr-1">{tabId}</span>
            <XIcon
              size={12}
              className="ml-1 hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tabId);
              }}
            />
          </button>
        ))}
        <div className="ml-auto flex items-center">
          <button className="px-2 text-xs" onClick={toggleSplit}>
            {split ? "Single View" : "Split View"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TabManager;
