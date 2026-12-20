import { Alert } from "react-native";

export function confirm(
  title: string,
  message: string,
  on: () => unknown,
  pt: boolean,
  danger = true,
) {
  Alert.alert(title, message, [
    { text: pt ? "Cancelar" : "Cancel", style: "cancel" },
    {
      text: pt ? "Confirmar" : "Confirm",
      style: danger ? "destructive" : "default",
      onPress: () => on(),
    },
  ]);
}
