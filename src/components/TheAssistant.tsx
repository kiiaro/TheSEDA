import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { ArrowUpRight, MessageCircle, Minus, Send, X } from 'lucide-react-native';
import { DarkModeTheme } from '../types';
import { MotionButton as TouchableOpacity, useReducedMotion } from './Motion';

type ChatMessage = {
  id: string;
  from: 'assistant' | 'user';
  text: string;
};

const QUICK_QUESTIONS = [
  'Criar conta ou entrar',
  'Registrar pressão ou glicemia',
  'Adicionar um remédio',
  'Conectar com profissional',
  'Agendar consulta',
  'Alterar foto e perfil',
];

function answerQuestion(question: string): string {
  const q = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  if (/google/.test(q)) {
    return 'Na tela de acesso, toque em “Continuar com o Google”. Se aparecer que o provedor não está habilitado, use e-mail e senha ou fale com o suporte do SEDA.';
  }
  if (/senha|esqueci|recuper|login|entrar|cadastro|cadastrar|criar conta|e-mail|email/.test(q)) {
    return 'Para criar uma conta, escolha “Criar meu cadastro”, selecione seu perfil e preencha os dados. Para entrar, use o mesmo e-mail e senha. Se esqueceu a senha, toque em “Esqueci a senha” e confira sua caixa de entrada e o spam. Se o e-mail de confirmação não chegar, não repita o cadastro várias vezes; peça ajuda ao suporte.';
  }
  if (/pressao|glicem|medicao|medir|registrar.*saude/.test(q)) {
    return 'Na tela Início, toque no botão “+” e escolha Pressão Arterial ou Glicemia Capilar. Preencha os valores mostrados no aparelho e salve. O SEDA guarda o registro no seu histórico para você acompanhar com seu profissional.';
  }
  if (/remedio|remedios|medic|dose|horario/.test(q)) {
    return 'Abra Perfil > Configurar perfil e vá até “Prescrição & Remédios”. Informe o nome, a dose e a frequência conforme a receita; o horário aceita, por exemplo, 08:00 ou 0800. Toque em “Adicionar medicamento” e depois em “Salvar alterações”. O app não substitui a orientação do profissional de saúde.';
  }
  if (/qr|codigo|conectar|vincular|profissional|medico|medica|ubs/.test(q)) {
    return 'Para se conectar: o profissional abre Pacientes e gera um QR Code. No seu app, abra Equipe de Cuidado > “Escanear QR Code do Médico” e autorize a câmera. Também é possível digitar o código exibido pelo profissional.';
  }
  if (/consulta|agenda|agendar|horario/.test(q)) {
    return 'Abra Agenda/Consultas e toque em registrar consulta. A data aceita DD/MM/AAAA, AAAA-MM-DD ou 8 números (por exemplo, 30112026). O horário aceita HH:MM ou 4 números (1100). Confira os dados antes de salvar.';
  }
  if (/foto|perfil|nome|telefone|dados pessoais/.test(q)) {
    return 'Abra Perfil > Configurar perfil. Toque em “Adicionar foto” ou “Trocar foto” para escolher uma imagem da galeria e recortá-la. Edite os campos desejados e toque em “Salvar alterações”.';
  }
  if (/familiar|cuidador|familia/.test(q)) {
    return 'Escolha o perfil Familiar ao criar sua conta. Depois, na área Família, você pode acompanhar as informações autorizadas do paciente. Para acompanhar dados de outra pessoa, peça que ela confirme o vínculo e as permissões antes de compartilhar.';
  }
  if (/chat|mensagem|conversar|falar com/.test(q)) {
    return 'Depois que paciente e profissional estiverem conectados, abra Equipe de Cuidado ou Pacientes, escolha a pessoa e toque em “Chat”. As mensagens servem para comunicação pelo app; em uma emergência, procure o serviço de urgência.';
  }
  if (/alerta|notificacao|aviso/.test(q)) {
    return 'Toque em “Alertas” na barra inferior para ver avisos e lembretes. Você também pode abrir Perfil > Configurações para conferir preferências do aplicativo.';
  }
  if (/ajuda|suporte|atendente|problema|erro/.test(q)) {
    return 'Posso explicar as tarefas mais comuns do aplicativo. Se o problema continuar, toque em “Falar com suporte” abaixo para abrir a área de suporte do SEDA.';
  }
  if (/dor|sintoma|diagnost|tratamento|tomar|parar de tomar/.test(q)) {
    return 'Posso ensinar a usar o aplicativo, mas não consigo avaliar sintomas nem orientar tratamento ou mudança de remédios. Fale com seu profissional de saúde; se for urgente, procure um serviço de emergência.';
  }
  return 'Ainda não reconheci essa dúvida. Posso ajudar com cadastro e senha, medições, remédios, consultas, QR Code, chat ou configuração do perfil. Escolha uma opção abaixo ou escreva de outro jeito.';
}

export function TheAssistant({
  visible,
  dm,
  onOpenSupport,
}: {
  visible: boolean;
  dm: DarkModeTheme;
  onOpenSupport: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', from: 'assistant', text: 'Olá! 👋 Eu sou The Assistente. Como posso te ajudar hoje?' },
  ]);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const listRef = useRef<ScrollView>(null);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelWidth = Math.max(280, Math.min(width - 28, 380));
  const panelHeight = Math.max(330, Math.min(height * (keyboardOpen ? 0.82 : 0.72), 540));
  const quickQuestions = useMemo(() => QUICK_QUESTIONS, []);

  useEffect(() => {
    if (!visible) {
      setOpen(false);
      return;
    }
    if (reducedMotion) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.045, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    if (!open) animation.start();
    return () => animation.stop();
  }, [open, pulse, reducedMotion, visible]);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    if (open) {
      setMounted(true);
      if (reducedMotion) {
        opacity.setValue(1);
        scale.setValue(1);
      } else {
        opacity.setValue(0);
        scale.setValue(0.94);
        Animated.parallel([
          Animated.timing(opacity, { toValue: 1, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, speed: 22, bounciness: 7, useNativeDriver: true }),
        ]).start();
      }
    } else if (mounted) {
      if (reducedMotion) {
        setMounted(false);
      } else {
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 140, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 0.96, duration: 140, useNativeDriver: true }),
        ]).start(({ finished }) => { if (finished) setMounted(false); });
      }
    }
  }, [mounted, open, opacity, reducedMotion, scale]);

  useEffect(() => () => {
    if (replyTimer.current) clearTimeout(replyTimer.current);
  }, []);

  useEffect(() => {
    if (messages.length > 1 || typing) listRef.current?.scrollToEnd({ animated: true });
  }, [messages, typing]);

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || typing) return;
    setMessages((current) => [...current, { id: `user-${Date.now()}`, from: 'user', text }]);
    setDraft('');
    setTyping(true);
    if (replyTimer.current) clearTimeout(replyTimer.current);
    replyTimer.current = setTimeout(() => {
      setMessages((current) => [...current, { id: `assistant-${Date.now()}`, from: 'assistant', text: answerQuestion(text) }]);
      setTyping(false);
      replyTimer.current = null;
    }, reducedMotion ? 0 : 420);
  };

  if (!visible) return null;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {mounted ? (
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.panel,
            {
              width: panelWidth,
              height: panelHeight,
              bottom: keyboardOpen ? 8 : 92,
              right: 14,
              backgroundColor: dm.card,
              borderColor: dm.border,
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <View style={styles.header}>
            <Image source={require('../../assets/the-assistente.png')} style={styles.headerAvatar} />
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>The Assistente</Text>
              <View style={styles.onlineRow}><View style={styles.onlineDot} /><Text style={styles.onlineText}>Disponível para ajudar</Text></View>
            </View>
            <TouchableOpacity onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Minimizar The Assistente" style={styles.headerIcon}>
              <Minus size={19} color="#143C3A" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Fechar The Assistente" style={styles.headerIcon}>
              <X size={18} color="#143C3A" />
            </TouchableOpacity>
          </View>

          <ScrollView ref={listRef} style={styles.messages} contentContainerStyle={styles.messagesContent} keyboardShouldPersistTaps="handled">
            {messages.map((message) => (
              <View key={message.id} style={[styles.messageRow, message.from === 'user' && styles.userMessageRow]}>
                {message.from === 'assistant' ? <Image source={require('../../assets/the-assistente.png')} style={styles.messageAvatar} /> : null}
                <View style={[
                  styles.bubble,
                  message.from === 'assistant'
                    ? { backgroundColor: dm.inputBg, borderBottomLeftRadius: 5 }
                    : styles.userBubble,
                ]}>
                  <Text style={[styles.messageText, { color: message.from === 'assistant' ? dm.text : '#073D34' }]}>{message.text}</Text>
                </View>
              </View>
            ))}
            {typing ? (
              <View style={styles.messageRow}>
                <Image source={require('../../assets/the-assistente.png')} style={styles.messageAvatar} />
                <View style={[styles.typingBubble, { backgroundColor: dm.inputBg }]}><Text style={[styles.typingText, { color: dm.sub }]}>The Assistente está respondendo…</Text></View>
              </View>
            ) : null}
            {messages.length <= 1 ? (
              <View style={styles.quickList}>
                <Text style={[styles.quickHeading, { color: dm.sub }]}>DÚVIDAS FREQUENTES</Text>
                {quickQuestions.map((question) => (
                  <TouchableOpacity key={question} onPress={() => ask(question)} accessibilityRole="button" style={[styles.quickButton, { borderColor: dm.border, backgroundColor: dm.card }]}>
                    <Text style={[styles.quickText, { color: dm.text }]}>{question}</Text>
                    <ArrowUpRight size={15} color="#0EAA8A" />
                  </TouchableOpacity>
                ))}
                <TouchableOpacity onPress={onOpenSupport} accessibilityRole="button" style={styles.supportLink}>
                  <Text style={styles.supportLinkText}>Falar com suporte</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.composer, { backgroundColor: dm.inputBg, borderColor: dm.border }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => ask(draft)}
              placeholder="Digite sua dúvida…"
              placeholderTextColor={dm.sub}
              accessibilityLabel="Escreva uma pergunta para The Assistente"
              returnKeyType="send"
              blurOnSubmit={false}
              editable={!typing}
              style={[styles.input, { color: dm.text }]}
            />
            <TouchableOpacity onPress={() => ask(draft)} disabled={!draft.trim() || typing} accessibilityRole="button" accessibilityLabel="Enviar pergunta" style={[styles.sendButton, (!draft.trim() || typing) && styles.disabledSend]}>
              <Send size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      ) : null}

      {!open && !keyboardOpen ? (
        <Animated.View style={[styles.floatingWrap, { transform: [{ scale: reducedMotion ? 1 : pulse }] }]}>
          <TouchableOpacity
            onPress={() => setOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Abrir The Assistente para tirar dúvidas"
            style={styles.floatingButton}
          >
            <MessageCircle size={26} color="#FFFFFF" strokeWidth={2.4} />
            <View style={styles.floatingBadge}><Text style={styles.floatingBadgeText}>?</Text></View>
          </TouchableOpacity>
          <Text style={styles.floatingLabel}>Ajuda</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    borderWidth: 1,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#102B28',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 18,
  },
  header: {
    minHeight: 64,
    backgroundColor: '#F7FFFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E6F2EE',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  headerAvatar: { width: 40, height: 40, borderRadius: 14 },
  headerText: { flex: 1, gap: 3 },
  headerTitle: { fontSize: 15, color: '#183B37', fontWeight: '800' },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#11B992' },
  onlineText: { fontSize: 11, color: '#68827D' },
  headerIcon: { width: 32, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  messages: { flex: 1 },
  messagesContent: { padding: 12, gap: 10, paddingBottom: 16 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 7 },
  userMessageRow: { justifyContent: 'flex-end' },
  messageAvatar: { width: 27, height: 27, borderRadius: 10 },
  bubble: { maxWidth: '84%', borderRadius: 17, paddingHorizontal: 13, paddingVertical: 10 },
  userBubble: { backgroundColor: '#20D6AF', borderBottomRightRadius: 5 },
  messageText: { fontSize: 14, lineHeight: 20 },
  typingBubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9 },
  typingText: { fontSize: 12, fontStyle: 'italic' },
  quickList: { gap: 7, marginTop: 3, marginLeft: 34 },
  quickHeading: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 1 },
  quickButton: { minHeight: 38, borderWidth: 1, borderRadius: 13, paddingHorizontal: 10, paddingVertical: 7, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 7 },
  quickText: { flex: 1, fontSize: 12, fontWeight: '600' },
  supportLink: { minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  supportLinkText: { color: '#058F76', fontSize: 13, fontWeight: '800', textDecorationLine: 'underline' },
  composer: { minHeight: 58, borderTopWidth: 1, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minHeight: 42, fontSize: 14, paddingHorizontal: 8, paddingVertical: 7 },
  sendButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#08AF8C', alignItems: 'center', justifyContent: 'center' },
  disabledSend: { opacity: 0.5 },
  floatingWrap: { position: 'absolute', right: 17, bottom: 94, alignItems: 'center', gap: 3 },
  floatingButton: { width: 60, height: 60, borderRadius: 22, backgroundColor: '#08BA96', alignItems: 'center', justifyContent: 'center', shadowColor: '#037A64', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.28, shadowRadius: 10, elevation: 9 },
  floatingBadge: { position: 'absolute', top: -3, right: -3, width: 21, height: 21, borderRadius: 11, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#08BA96', alignItems: 'center', justifyContent: 'center' },
  floatingBadgeText: { color: '#07866E', fontWeight: '900', fontSize: 13 },
  floatingLabel: { color: '#057D68', fontSize: 11, fontWeight: '800', backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
});
