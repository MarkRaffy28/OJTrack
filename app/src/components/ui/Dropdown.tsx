import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, Menu, Text, TouchableRipple } from "react-native-paper";
import { DatePickerModal } from "react-native-paper-dates";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useTheme } from "@/store/settings.store";
import { formatDateOnly, formatShortDate, parseDateOnly } from "@/utils/date.utils";

export type DropdownOption<T extends string = string> = {
  value: T;
  label: string;
};

export type DateRangeValue<T extends string = string> = {
  range: T;
  start_date?: string;
  end_date?: string;
};

type Props<T extends string = string> = {
  value: T | DateRangeValue<T>;
  options: DropdownOption<T>[];
  icon?: string;
  enableDateRange?: boolean;
  customRangeValue?: T;

  onChange: ((value: T) => void) | ((value: DateRangeValue<T>) => void);
};

export function Dropdown<T extends string = string>({
  value,
  options,
  icon,
  enableDateRange,
  customRangeValue = "date_range" as T,
  onChange,
}: Props<T>) {
  const theme = useTheme();

  const [menuVisible, setMenuVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);

  const isRangeObject = typeof value === "object" && value !== null;
  const currentRange = isRangeObject ? value.range : value;
  const isDateRangeEnabled = enableDateRange ?? isRangeObject;

  const selectedLabel = (() => {
    if (
      isRangeObject &&
      value.range === customRangeValue &&
      value.start_date &&
      value.end_date
    ) {
      return `${formatShortDate(value.start_date)} – ${formatShortDate(value.end_date)}`;
    }

    return (
      options.find((opt) => opt.value === currentRange)?.label ?? options[0]?.label ?? ""
    );
  })();

  const handleSelectOption = (option: T) => {
    setMenuVisible(false);

    if (isDateRangeEnabled && option === customRangeValue) {
      setPickerVisible(true);
      return;
    }

    if (isRangeObject) {
      (onChange as (val: DateRangeValue<T>) => void)({ range: option });
    } else {
      (onChange as (val: T) => void)(option);
    }
  };

  const handleConfirmRange = ({
    startDate,
    endDate,
  }: {
    startDate: Date | undefined;
    endDate: Date | undefined;
  }) => {
    setPickerVisible(false);

    if (startDate && endDate) {
      const rangeVal: DateRangeValue<T> = {
        range: customRangeValue,
        start_date: formatDateOnly(startDate),
        end_date: formatDateOnly(endDate),
      };

      if (isRangeObject) {
        (onChange as (val: DateRangeValue<T>) => void)(rangeVal);
      } else {
        (onChange as (val: T) => void)(customRangeValue);
      }
    }
  };

  return (
    <View style={styles.container}>
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchorPosition="bottom"
        contentStyle={styles.menu}
        anchor={
          <TouchableRipple
            borderless
            style={[styles.trigger, { backgroundColor: theme.colors.secondaryContainer }]}
            onPress={() => setMenuVisible(true)}
          >
            <View style={styles.triggerContent}>
              {icon ? (
                <Icon
                  source={icon}
                  size={ICON_SIZES.md}
                  color={theme.colors.onSecondaryContainer}
                />
              ) : null}

              <Text
                variant="labelLarge"
                numberOfLines={1}
                style={[styles.label, { color: theme.colors.onSecondaryContainer }]}
              >
                {selectedLabel}
              </Text>

              <Icon
                source={menuVisible ? "chevron-up" : "chevron-down"}
                size={ICON_SIZES.md}
                color={theme.colors.onSecondaryContainer}
              />
            </View>
          </TouchableRipple>
        }
      >
        {options.map((option) => {
          const selected = currentRange === option.value;
          const isCustom = isDateRangeEnabled && option.value === customRangeValue;

          return (
            <Menu.Item
              key={option.value}
              title={option.label}
              trailingIcon={selected ? "check" : isCustom ? "chevron-right" : undefined}
              style={selected && { backgroundColor: theme.colors.primaryContainer }}
              titleStyle={selected && { color: theme.colors.onPrimaryContainer }}
              onPress={() => handleSelectOption(option.value)}
            />
          );
        })}
      </Menu>

      {isDateRangeEnabled ? (
        <DatePickerModal
          locale="en"
          mode="range"
          visible={pickerVisible}
          onDismiss={() => setPickerVisible(false)}
          startDate={
            isRangeObject && value.start_date
              ? parseDateOnly(value.start_date)
              : undefined
          }
          endDate={
            isRangeObject && value.end_date ? parseDateOnly(value.end_date) : undefined
          }
          onConfirm={handleConfirmRange}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    marginBottom: 12,
  },
  trigger: {
    borderRadius: 14,
  },
  triggerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingHorizontal: 14,
  },
  label: {
    flexShrink: 1,
  },
  menu: {
    borderRadius: 12,
  },
});
