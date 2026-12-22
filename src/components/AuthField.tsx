import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type Props = {
  icon: "user" | "key";
  value: string;
  onChangeText: (value: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "characters";
  placeholder?: string;
  trailing?: { label: string; onPress: () => void };
};

export function AuthField({
  icon,
  value,
  onChangeText,
  secureTextEntry,
  autoCapitalize = "none",
  placeholder,
  trailing,
}: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.icon}>{icon === "user" ? "👤" : "🔑"}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        placeholder={placeholder}
        placeholderTextColor="#8e8e93"
        style={styles.input}
      />
      {trailing ? (
        <Pressable onPress={trailing.onPress} style={styles.trailing}>
          <Text style={styles.trailingText}>{trailing.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#c7c7cc",
    borderRadius: 4,
    paddingHorizontal: 8,
  },
  icon: { fontSize: 16, width: 24, textAlign: "center", color: "#8e8e93" },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 10,
    paddingHorizontal: 6,
    fontSize: 16,
  },
  trailing: { paddingHorizontal: 6, paddingVertical: 8 },
  trailingText: { fontSize: 18 },
});
