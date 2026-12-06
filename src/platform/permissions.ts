import * as Location from "expo-location";
import * as Notifications from "expo-notifications";

export async function permissionStatus() {
  return {
    fg: (await Location.getForegroundPermissionsAsync()).status,
    bg: (await Location.getBackgroundPermissionsAsync()).status,
    nt: (await Notifications.getPermissionsAsync()).status,
  };
}
