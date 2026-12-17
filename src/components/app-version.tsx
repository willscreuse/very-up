import Constants from 'expo-constants';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text } from 'react-native';

import { feedback } from '@/services/feedback';
import { colors, font, radius, spacing } from '@/theme/tokens';

/** Page de la dernière version publiée (APK à télécharger). */
export const LATEST_RELEASE_URL = 'https://github.com/willscreuse/very-up/releases/latest';

/** La version web se met à jour toute seule (bandeau « Nouvelle version disponible »). */
export const showsUpdateLink = Platform.OS !== 'web';

/**
 * Version de l'app et lien vers la dernière version, affichés en touchant le logo.
 * Une fenêtre par-dessus l'écran : la page d'accueil ne bouge pas. Toucher
 * n'importe où (sauf le bouton) la referme.
 * L'app n'a pas accès à Internet : c'est le navigateur qui ouvre la page de
 * téléchargement, d'où l'on installe le nouvel APK par-dessus l'ancien.
 */
export function AppVersion({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const version = Constants.expoConfig?.version ?? '?';
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fermer"
        onPress={onClose}
        style={styles.backdrop}>
        <Pressable onPress={onClose} style={styles.box}>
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
          <Text style={styles.close}>Toucher pour fermer</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 5, 25, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  close: { color: colors.textMuted, fontSize: font.caption - 1, opacity: 0.7 },
  box: {
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
    width: '100%',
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
