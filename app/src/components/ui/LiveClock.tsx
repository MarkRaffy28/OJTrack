import { ComponentProps, useEffect, useState } from "react";
import { Text } from "react-native-paper";

import { formatDateTime } from "@/utils/date.utils";

type Props = Omit<ComponentProps<typeof Text>, "children"> & {
  intervalMs?: number;
};

export function LiveClock({ intervalMs = 1000, ...props }: Props) {
  const [label, setLabel] = useState(() => formatDateTime());

  useEffect(() => {
    const timer = setInterval(() => {
      setLabel(formatDateTime());
    }, intervalMs);

    return () => {
      clearInterval(timer);
    };
  }, [intervalMs]);

  return <Text {...props}>{label}</Text>;
}
