import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Image,
} from 'react-native';
import { Eye, EyeOff, ArrowRight } from 'lucide-react-native';
import { COLORS } from '../constants/theme';
import { DarkModeTheme, Screen } from '../types';
import { FadeInItem, MotionButton as TouchableOpacity } from '../components/Motion';
import { useInputVisibility } from '../components/useInputVisibility';
import { friendlyAuthError } from '../lib/authErrors';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  notice?: string;
  onNavigate: (screen: Screen) => void;
  dm: DarkModeTheme;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  onResetPassword,
  notice,
  onNavigate,
  dm,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'pass' | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const passwordRef = useRef<TextInput>(null);
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const { scrollRef, keepInputVisible } = useInputVisibility();

  const handleLogin = async () => {
    const targetEmail = email.trim();
    if (!targetEmail || !password) {
      setMessage('Preencha seu e-mail e senha para entrar.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setMessage('Confira o formato do e-mail e tente novamente.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await onLogin(targetEmail.toLowerCase(), password);
    } catch (error) {
      setMessage(friendlyAuthError(error, 'login'));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPass = async () => {
    if (!email.trim()) {
      setMessage('Digite seu e-mail para recuperar a senha.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage('Confira o formato do e-mail e tente novamente.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await onResetPassword(email.trim().toLowerCase());
      setMessage('Se este e-mail estiver cadastrado, enviamos o link de recuperação. Confira também a pasta de spam.');
    } catch (error) {
      setMessage(friendlyAuthError(error, 'reset'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.container, { backgroundColor: dm.bg }]}
      contentContainerStyle={[styles.contentContainer, compact && styles.contentCompact]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Minimalist Top Logo Block */}
      <FadeInItem delay={0}>
        <View style={styles.brandHeader}>
          <Image
            source={require('../../assets/the_seda_logo.png')}
            style={styles.logoImg}
            resizeMode="contain"
            accessibilityLabel="the seda"
          />
          <Text style={[styles.title, { color: dm.text }]}>Acesse sua conta</Text>
          <Text style={[styles.subtitle, { color: dm.text, fontWeight: '700' }]}>
            Sistema de Equilíbrio de Diabetes e Artérias
          </Text>
          <Text style={[styles.subtitle, { color: dm.sub }]}>
            Seu diário de saúde preventiva
          </Text>
        </View>
      </FadeInItem>

      {/* Main Minimalist Card */}
      <FadeInItem delay={80}>
        <View
          style={[
            styles.card,
            compact && styles.cardCompact,
            {
              backgroundColor: dm.card,
              borderColor: dm.border,
            },
          ]}
        >
          {/* Input Fields */}
          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: dm.sub }]}>E-mail</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={(event) => {
                setFocusedField('email');
                keepInputVisible(event);
              }}
              onBlur={() => setFocusedField(null)}
              placeholder="voce@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              placeholderTextColor={dm.sub}
              style={[
                styles.input,
                {
                  backgroundColor: dm.inputBg,
                  color: dm.text,
                  borderColor: focusedField === 'email' ? COLORS.primary : dm.border,
                },
              ]}
            />
          </View>

          <View style={styles.formGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.inputLabel, { color: dm.sub }]}>Senha</Text>
              <TouchableOpacity onPress={handleForgotPass} disabled={busy} accessibilityRole="button">
                <Text style={[styles.forgotText, { color: '#00b690' }]}>
                  Esqueci a senha
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.passwordWrapper}>
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoComplete="current-password"
                onFocus={(event) => {
                  setFocusedField('pass');
                  keepInputVisible(event);
                }}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                placeholder="••••••••"
                placeholderTextColor={dm.sub}
                style={[
                  styles.input,
                  styles.passwordInput,
                  {
                    backgroundColor: dm.inputBg,
                    color: dm.text,
                    borderColor: focusedField === 'pass' ? COLORS.primary : dm.border,
                  },
                ]}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                hitSlop={8}
              >
                {showPassword ? (
                  <EyeOff size={18} color={dm.sub} />
                ) : (
                  <Eye size={18} color={dm.sub} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleLogin}
            disabled={busy}
            activeOpacity={0.8}
            style={[styles.loginBtn, { backgroundColor: '#00b690' }]}
          >
            <Text style={styles.loginBtnText}>{busy ? 'Entrando...' : 'Entrar no SEDA'}</Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>

          {message || notice ? (
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor: 'rgba(38, 77, 140, 0.08)',
                  borderColor: '#264d8c',
                },
              ]}
            >
              <Text style={[styles.feedbackText, { color: dm.text }]}>
                {message || notice}
              </Text>
            </View>
          ) : null}
        </View>
      </FadeInItem>

      <FadeInItem delay={140}>
        <View style={styles.bottomRow}>
          <Text style={[styles.bottomText, { color: dm.sub }]}>
            Primeiro acesso?{' '}
          </Text>
          <TouchableOpacity onPress={() => onNavigate('register')}>
            <Text style={[styles.registerLink, { color: '#00b690' }]}>
              Criar meu cadastro
            </Text>
          </TouchableOpacity>
        </View>
      </FadeInItem>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 28,
    justifyContent: 'center',
  },
  contentCompact: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 22,
    gap: 6,
  },
  logoImg: {
    width: 264,
    height: 156,
    marginTop: -12,
    marginBottom: -10,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  card: {
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
  },
  cardCompact: {
    padding: 18,
  },
  formGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 16,
    fontSize: 15,
    borderWidth: 1.5,
    fontWeight: '600',
  },
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    padding: 4,
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 18,
    marginTop: 6,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  feedbackBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  feedbackText: {
    fontSize: 12,
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  bottomText: {
    fontSize: 13,
  },
  registerLink: {
    fontSize: 13,
    fontWeight: '800',
  },
});
