import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Link } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Hero Section */}
        <View style={styles.hero}>
          <Text style={styles.title}>Stopmotion Maker</Text>
          <Text style={styles.subtitle}>
            AI 기반 스톱모션 & 색칠공부 제작
          </Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          <View style={styles.featureCard}>
            <Ionicons name="film-outline" size={32} color="#fff" />
            <Text style={styles.featureTitle}>스톱모션</Text>
            <Text style={styles.featureDesc}>
              AI로 연속 프레임 이미지 생성
            </Text>
          </View>

          <View style={styles.featureCard}>
            <Ionicons name="color-palette-outline" size={32} color="#fff" />
            <Text style={styles.featureTitle}>색칠공부</Text>
            <Text style={styles.featureDesc}>
              깔끔한 라인아트 도안 생성
            </Text>
          </View>
        </View>

        {/* CTA Button */}
        <Link href="/create" asChild>
          <TouchableOpacity style={styles.ctaButton}>
            <Ionicons name="add-circle" size={24} color="#000" />
            <Text style={styles.ctaText}>새로 만들기</Text>
          </TouchableOpacity>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  hero: {
    alignItems: "center",
    marginBottom: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
  },
  features: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 48,
  },
  featureCard: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginTop: 12,
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 12,
    color: "#888",
    textAlign: "center",
  },
  ctaButton: {
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  ctaText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
});
