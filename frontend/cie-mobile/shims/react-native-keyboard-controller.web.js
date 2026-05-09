// Web shim for react-native-keyboard-controller
// Native keyboard controller APIs are not available on web.
import React from 'react';
import { ScrollView } from 'react-native';

export function KeyboardProvider({ children }) {
  return children;
}

export function KeyboardAwareScrollView({ children, keyboardShouldPersistTaps, ...props }) {
  return <ScrollView keyboardShouldPersistTaps={keyboardShouldPersistTaps} {...props}>{children}</ScrollView>;
}

export function useKeyboardHandler() {
  return {};
}

export function useReanimatedKeyboardAnimation() {
  return { height: { value: 0 }, state: { value: 0 } };
}

export function useKeyboardController() {
  return { setEnabled: () => {} };
}
