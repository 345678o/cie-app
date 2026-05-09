// Web shim for expo-symbols (iOS only)
import React from 'react';
import { View } from 'react-native';

export function SymbolView({ name, size = 22, tintColor, ...props }) {
  // On web, render nothing (icons are handled by Feather fallback in the component)
  return null;
}
