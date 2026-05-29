import { useContext, useCallback } from "react";
import { TabsContext } from "@/components/ui/tabs";

/** Navigate between tabs programmatically */
export function useTabsNav() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("useTabsNav must be used within <Tabs>");
  const { activeTab, setActiveTab, tabOrder } = ctx;

  const goNext = useCallback(() => {
    const idx = tabOrder.indexOf(activeTab);
    if (idx < tabOrder.length - 1) setActiveTab(tabOrder[idx + 1]);
  }, [activeTab, setActiveTab, tabOrder]);

  const goPrev = useCallback(() => {
    const idx = tabOrder.indexOf(activeTab);
    if (idx > 0) setActiveTab(tabOrder[idx - 1]);
  }, [activeTab, setActiveTab, tabOrder]);

  const idx = tabOrder.indexOf(activeTab);
  const hasPrev = idx > 0;
  const hasNext = idx < tabOrder.length - 1;

  return { goNext, goPrev, hasPrev, hasNext };
}
