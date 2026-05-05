import { useEffect, useState } from "react";

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    if (typeof window === "undefined") {
      return typeof initialValue === "function" ? initialValue() : initialValue;
    }

    const rawValue = window.localStorage.getItem(key);

    if (rawValue !== null) {
      try {
        return JSON.parse(rawValue);
      } catch (error) {
        console.warn(`Unable to parse localStorage key "${key}".`, error);
      }
    }

    return typeof initialValue === "function" ? initialValue() : initialValue;
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}
