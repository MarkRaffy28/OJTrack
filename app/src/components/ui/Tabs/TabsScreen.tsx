import { ReactNode } from "react";

export type TabsScreenProps = {
  label: string;
  icon?: string;
  badge?: number | boolean;
  disabled?: boolean;
  children: ReactNode;
};

// Configuration only. Tabs reads these props and renders the content.
export function TabsScreen(_props: TabsScreenProps) {
  return null;
}
