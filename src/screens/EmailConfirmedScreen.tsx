import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCircle2 } from 'lucide-react-native';
import { DarkModeTheme } from '../types';
import { FadeInItem, MotionButton } from '../components/Motion';

interface Props {
  onContinue: () => void;
  dm: DarkModeTheme;
}

export const EmailConfirmedScreen: React.FC<Props> = ({ onContinue, dm }) => (
  <View style={[styles.container, { backgroundColor: dm.bg }]}>
    <FadeInItem delay={80}>
      <View style={[styles.card, { backgroundColor: dm.card, borderColor: dm.border }]}>
        <View style={styles.iconCircle}>
          <CheckCircle2 size={42} color="#00A987" strokeWidth={2.3} />
        </View>
        <Text style={[styles.title, { color: dm.text }]}>Cadastro confirmado!</Text>
        <Text style={[styles.description, { color: dm.sub }]}>
          Seu e-mail foi confirmado e sua conta já está ativa. Você já pode acessar o theSEDA.
        </Text>
        <MotionButton
          onPress={onContinue}
          activeOpacity={0.85}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Entrar no theSEDA"
        >
          <Text style={styles.buttonText}>Entrar no theSEDA</Text>
          <ArrowRight size={18} color="#FFFFFF" />
        </MotionButton>
      </View>
    </FadeInItem>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 22 },
  card: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 32,
    gap: 14,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 169, 135, 0.12)',
    marginBottom: 4,
  },
  title: { fontSize: 23, fontWeight: '800', textAlign: 'center' },
  description: { fontSize: 15, lineHeight: 23, textAlign: 'center', maxWidth: 340 },
  button: {
    minHeight: 52,
    alignSelf: 'stretch',
    borderRadius: 16,
    backgroundColor: '#00A987',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
