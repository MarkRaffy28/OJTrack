import { useState } from "react";

export function useTabs(defaultIndex = 0) {
  const [index, setIndex] = useState(defaultIndex);

  return {
    index,
    setIndex,
    // Spread onto <Tabs />.
    tabsProps: {
      index,
      onChangeIndex: setIndex,
    },
  };
}
