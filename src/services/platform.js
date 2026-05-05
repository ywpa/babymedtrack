import { Capacitor } from "@capacitor/core";

export function isNativeApp() {
  return Capacitor.isNativePlatform();
}

export function isNativeAndroidApp() {
  return Capacitor.getPlatform() === "android";
}

export function getPlatformLabel() {
  if (isNativeAndroidApp()) {
    return "android";
  }

  return Capacitor.getPlatform();
}
