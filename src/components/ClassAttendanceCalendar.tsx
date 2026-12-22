import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { calendarMonthCells } from "../dates";
import { strings } from "../strings";

type Props = {
  today: string;
  initialDates: string[];
  error: string | null;
  onCancel: () => void;
  onSave: (dates: string[]) => void;
};

function parseIso(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function ClassAttendanceCalendar({
  today,
  initialDates,
  error,
  onCancel,
  onSave,
}: Props) {
  const todayDate = parseIso(today);
  const [cursor, setCursor] = useState({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
  });
  const [selected, setSelected] = useState<string[]>([...initialDates].sort());
  const [focusDate, setFocusDate] = useState(initialDates[initialDates.length - 1] ?? today);
  const ignorePress = useRef(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      ignorePress.current = false;
    }, 400);
    return () => clearTimeout(timer);
  }, []);
  const cells = useMemo(
    () => calendarMonthCells(cursor.year, cursor.month),
    [cursor.month, cursor.year]
  );
  const weeks = useMemo(() => {
    const rows: (string | null)[][] = [];
    for (let index = 0; index < cells.length; index += 7) {
      rows.push(cells.slice(index, index + 7));
    }
    return rows;
  }, [cells]);
  const focus = parseIso(focusDate);

  function shiftMonth(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  }

  function toggleDate(isoDate: string) {
    if (ignorePress.current) return;
    if (isoDate > today) return;
    setFocusDate(isoDate);
    setSelected((current) =>
      current.includes(isoDate)
        ? current.filter((date) => date !== isoDate)
        : [...current, isoDate].sort()
    );
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <View style={styles.hero}>
          <Text style={styles.year}>{focus.getFullYear()}</Text>
          <Text style={styles.heroDate}>
            {strings.weekdayNames[focus.getDay()]}, {String(focus.getDate()).padStart(2, "0")}/
            {String(focus.getMonth() + 1).padStart(2, "0")}
          </Text>
        </View>
        <View style={styles.monthBar}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.nav}>
            <Text style={styles.navText}>‹</Text>
          </Pressable>
          <Text style={styles.monthLabel}>
            {strings.monthNames[cursor.month]} {cursor.year}
          </Text>
          <Pressable onPress={() => shiftMonth(1)} style={styles.nav}>
            <Text style={styles.navText}>›</Text>
          </Pressable>
        </View>
        <View style={styles.weekRow}>
          {strings.weekdays.map((day) => (
            <Text key={day} style={styles.weekday}>
              {day}
            </Text>
          ))}
        </View>
        {weeks.map((week, weekIndex) => (
          <View key={`week-${weekIndex}`} style={styles.weekRow}>
            {week.map((isoDate, index) => {
              if (!isoDate) {
                return <View key={`empty-${weekIndex}-${index}`} style={styles.dayCell} />;
              }
              const day = Number(isoDate.slice(-2));
              const isSelected = selected.includes(isoDate);
              const isFuture = isoDate > today;
              return (
                <Pressable
                  key={isoDate}
                  onPress={() => toggleDate(isoDate)}
                  style={styles.dayCell}
                  disabled={isFuture}
                >
                  <View style={[styles.dayBubble, isSelected && styles.dayBubbleOn]}>
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.dayTextOn,
                        isFuture && styles.dayTextFuture,
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Pressable onPress={onCancel}>
            <Text style={styles.cancel}>{strings.cancel}</Text>
          </Pressable>
          <Pressable onPress={() => onSave(selected)}>
            <Text style={styles.save}>{strings.save}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 16,
    zIndex: 30,
  },
  card: { backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", maxWidth: 420, width: "100%", alignSelf: "center" },
  hero: { backgroundColor: "#e91e63", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18 },
  year: { color: "#fff", fontSize: 16, opacity: 0.9 },
  heroDate: { color: "#fff", fontSize: 28, fontWeight: "700", marginTop: 4 },
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingTop: 12,
  },
  nav: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  navText: { fontSize: 28, color: "#1c1c1e" },
  monthLabel: { fontSize: 16, fontWeight: "600" },
  weekRow: { flexDirection: "row", paddingHorizontal: 8, paddingTop: 8 },
  weekday: { flex: 1, textAlign: "center", color: "#8e8e93", fontSize: 12, fontWeight: "600" },
  dayCell: { flex: 1, height: 44, alignItems: "center", justifyContent: "center" },
  dayBubble: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  dayBubbleOn: { backgroundColor: "#e91e63" },
  dayText: { fontSize: 15, color: "#1c1c1e" },
  dayTextOn: { color: "#fff", fontWeight: "700" },
  dayTextFuture: { color: "#c7c7cc" },
  error: { color: "#ff3b30", paddingHorizontal: 16, paddingTop: 8 },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  cancel: { color: "#007aff", fontSize: 16 },
  save: { color: "#007aff", fontSize: 16, fontWeight: "700" },
});
