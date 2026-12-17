import Constants from 'expo-constants';
import { Linking, Platform, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { feedback } from '@/services/feedback';
import { colors, font, radius, spacing } from '@/theme/tokens';

/** Page de la dernière version publiée (APK à télécharger). */
export const LATEST_RELEASE_URL = 'https://github.com/willscreuse/very-up/releases/latest';

/** La version web se met à jour toute seule (bandeau « Nouvelle version disponible »). */
export const showsUpdateLink = Platform.OS !== 'web';

/**
 * Version de l'app et lien vers la dernière version, affichés en touchant le logo.
 * L'app n'a pas accès à Internet : c'est le navigateur qui ouvre la page de
 * téléchargement, d'où l'on installe le nouvel APK par-dessus l'ancien.
 */
export function AppVersion() {
  const version = Constants.expoConfig?.version ?? '?';
  return (
    <Animated.View entering={FadeInDown.springify()} exiting={FadeOut} style={styles.box}>
      <Text style={styles.version}>Very Up · version {version}</Text>
      <Pressable
        accessibilityRole="link"
        accessibilityHint="Ouvre la page de téléchargement dans le navigateur"
        onPress={() => {
          feedback.tap();
          Linking.openURL(LATEST_RELEASE_URL).catch(() => {});
        }}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonText}>🔄 Vérifier les mises à jour</Text>
      </Pressable>
      <Text style={styles.hint}>
        Si une version plus récente existe, télécharge l’APK et installe-le par-dessus : tes
        parties et tes cartes sont conservées.
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    maxWidth: 360,
  },
  version: { color: colors.textMuted, fontSize: font.caption, fontWeight: '700' },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  buttonText: { color: colors.primaryText, fontWeight: '900', fontSize: font.body },
  hint: { color: colors.textMuted, fontSize: font.caption - 1, textAlign: 'center', lineHeight: 18 },
});
