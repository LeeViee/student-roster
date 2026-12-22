import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { formatFeeInput, parseFeeInput } from "../money";
import { strings } from "../strings";

type Props = {
  error: string | null;
  onCancel: () => void;
  onPay: (sessionCount: number, amount: number) => void;
};

export function TuitionDialog({ error, onCancel, onPay }: Props) {
  const [sessionInput, setSessionInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function readAmount(): number | null {
    const parsed = parseFeeInput(amountInput);
    if (!parsed.ok || parsed.value <= 0) {
      setLocalError("Số tiền không hợp lệ");
      return null;
    }
    return parsed.value;
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{strings.payTuition}</Text>
        <View style={styles.block}>
          <Text style={styles.label}>{strings.courseSessions}</Text>
          <TextInput
            value={sessionInput}
            onChangeText={setSessionInput}
            keyboardType="numeric"
            placeholder="0"
            style={styles.input}
          />
          <Text style={styles.label}>{strings.paymentAmount}</Text>
          <TextInput
            value={amountInput}
            onChangeText={(text) => setAmountInput(formatFeeInput(text))}
            keyboardType="numeric"
            placeholder="0"
            style={styles.input}
          />
        </View>
        {error || localError ? <Text style={styles.error}>{error ?? localError}</Text> : null}
        <View style={styles.actions}>
          <Pressable onPress={onCancel}>
            <Text style={styles.link}>{strings.cancel}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              const amount = readAmount();
              if (amount == null) return;
              setLocalError(null);
              onPay(Number(sessionInput), amount);
            }}
          >
            <Text style={styles.link}>{strings.collectTuition}</Text>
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
    padding: 24,
    zIndex: 25,
  },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 12 },
  title: { fontSize: 17, fontWeight: "700" },
  block: { gap: 8 },
  label: { color: "#8e8e93", fontSize: 12 },
  input: { borderWidth: 1, borderColor: "#e5e5ea", borderRadius: 8, padding: 10, fontSize: 16 },
  error: { color: "#ff3b30" },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  link: { color: "#007aff", fontSize: 16 },
});
