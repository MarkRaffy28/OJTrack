import { StyleSheet, View } from "react-native";
import { Icon } from "react-native-paper";

import {
  ATTENDANCE_SESSIONS,
  ATTENDANCE_STATUS_COLORS,
} from "@/constants/attendance.constants";
import { ICON_SIZES } from "@/constants/icons.constants";
import { Attendance } from "@/schemas/attendance.schema";
import { Office } from "@/schemas/office.schema";
import { getAttendanceStatus } from "@/utils/attendance.utils";
import { useTheme } from "@/store/settings.store";

export type Props = {
  attendance?: Attendance | null;
  office?: Office | null;
};

export function AttendanceIndicators({ attendance = null, office = null }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.dots}>
      {ATTENDANCE_SESSIONS.map((session, index) => {
        const status = getAttendanceStatus(attendance, office, session);

        return (
          <Icon
            key={index}
            source="circle"
            size={ICON_SIZES.xs}
            color={theme.colors.palette[ATTENDANCE_STATUS_COLORS[status]]()}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: "row",
    gap: 4,
  },
});
