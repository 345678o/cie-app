const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Redirect native-only modules to web-safe shims when bundling for web
const webShims = {
  "react-native-keyboard-controller": path.resolve(
    __dirname,
    "shims/react-native-keyboard-controller.web.js"
  ),
  "expo-symbols": path.resolve(
    __dirname,
    "shims/expo-symbols.web.js"
  ),
  "expo-glass-effect": path.resolve(
    __dirname,
    "shims/expo-glass-effect.web.js"
  ),
  "expo-router/unstable-native-tabs": path.resolve(
    __dirname,
    "shims/expo-router-unstable-native-tabs.web.js"
  ),
};

const originalResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && webShims[moduleName]) {
    return {
      filePath: webShims[moduleName],
      type: "sourceFile",
    };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
