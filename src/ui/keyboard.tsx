import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, type ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Keeps inputs above the keyboard on both platforms. Expo apps are edge-to-edge on Android
 * (SDK 58), so the window no longer resizes for the keyboard: a behavior is needed on Android
 * too, and the offset is the header height (expo docs, "Keyboard handling").
 */
export function KeyboardAware({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  // The context, not useHeaderHeight(): it returns undefined instead of throwing off-stack.
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  return (
    <KeyboardAvoidingView
      style={[styles.flex, style]}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
