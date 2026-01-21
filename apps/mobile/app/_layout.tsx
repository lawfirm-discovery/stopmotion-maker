import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: "#000",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
          contentStyle: {
            backgroundColor: "#0a0a0a",
          },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: "Stopmotion Maker",
          }}
        />
        <Stack.Screen
          name="create"
          options={{
            title: "Create",
            presentation: "modal",
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
