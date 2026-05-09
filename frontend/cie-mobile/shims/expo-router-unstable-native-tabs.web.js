// Web shim for expo-router/unstable-native-tabs (iOS only)
import React from 'react';
import { View } from 'react-native';

export function NativeTabs({ children }) {
  return React.createElement(View, { style: { flex: 1 } }, children);
}

NativeTabs.Trigger = function ({ children }) {
  return null;
};

export function Icon() {
  return null;
}

export function Label() {
  return null;
}
