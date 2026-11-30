import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Keyboard,
} from 'react-native';
import {
  AlertTriangle,
  Stethoscope,
  Video,
  Check,
  ArrowRight,
} from 'lucide-react-native';
import { COLORS, SPECIALTIES } from '../constants/theme';
import { Appointment, DarkModeTheme, Screen, UserProfile } from '../types';
import { BackHeader } from '../components/BackHeader';
import { FadeInItem, MotionButton as TouchableOpacity } from '../components/Motion';
import { useInputVisibility } from '../components/useInputVisibility';
import { normalizeAppointmentTime, parseAppointmentDate, toLocalDateKey } from '../lib/healthUtils';

interface NewAppointmentScreenProps {
  onSaveAppointment: (appt: Appointment) => Promise<void>;
  userName: string;
  userType?: UserProfile['userType'];
  onNavigate: (screen: Screen) => void;
  onBack: () => void;
  dm: DarkModeTheme;
}

export const NewAppointmentScreen: React.FC<NewAppointmentScreenProps> = ({
  onSaveAppointment,
  userName,
  userType = 'Paciente',
  onNavigate,
  onBack,
  dm,
}) => {
  const [bookedBy, setBookedBy] = useState<'Paciente' | 'Familiar' | 'Profissional'>(
    userType === 'Profissional' ? 'Profissional' : userType === 'Familiar' ? 'Familiar' : 'Paciente'
  );
  const [type, setType] = useState<'presencial' | 'teleconsulta'>('presencial');
  const [doctor, setDoctor] = useState('');
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const { width } = useWindowDimensions();
  const { scrollRef, keepInputVisible } = useInputVisibility();

  const showError = (message: string) => {
    setErrorMessage(message);
    Keyboard.dismiss();
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleSave = async () => {
    if (!doctor.trim()) {
      showError('Informe o nome do médico ou especialista.');
      return;
    }
    const normalizedDate = parseAppointmentDate(date);
    if (!normalizedDate || normalizedDate < toLocalDateKey(new Date())) {
      showError('Informe uma data válida a partir de hoje (DD/MM/AAAA, AAAA-MM-DD ou 8 números).');
      return;
    }
    const normalizedTime = normalizeAppointmentTime(time);
    if (!normalizedTime) {
      showError('Informe um horário válido, como 11:00 ou 1100.');
      return;
    }
    if (type === 'teleconsulta' && meetingUrl.trim() && !/^https:\/\/[^\s]+$/i.test(meetingUrl.trim())) {
      showError('O link da teleconsulta deve começar com https://.'); return;
    }

    setErrorMessage('');

    const newAppt: Appointment = {
      id: Date.now(),
      doctor: doctor.trim(),
      specialty: specialty,
      date: normalizedDate,
      time: normalizedTime,
      type: type,
      status: 'pending',
      location: type === 'presencial' ? selectedLocation.trim() : 'Teleconsulta',
      meetingUrl: type === 'teleconsulta' ? meetingUrl.trim() : undefined,
      bookedBy:
        bookedBy === 'Paciente'
          ? userName
          : bookedBy === 'Profissional'
            ? `Dr(a). ${userName}`
            : 'Familiar / Cuidador',
      notes: notes.trim(),
    };

    setSaving(true);
    try { await onSaveAppointment(newAppt); onNavigate('appointments'); }
    catch (error) { showError(error instanceof Error ? error.message : 'Não foi possível salvar a consulta.'); }
    finally { setSaving(false); }
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.container, { backgroundColor: dm.bg }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <BackHeader
        title="Registrar Consulta"
        subtitle="Guarde aqui os dados de uma consulta já marcada"
        onBack={onBack}
        dm={dm}
      />

      <View style={styles.form}>
        {/* Error */}
        {errorMessage ? (
          <View style={styles.errorBox}>
            <AlertTriangle size={16} color="#DC2626" />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* 1. Quem agenda */}
        <FadeInItem delay={0}>
        <View
          style={[
            styles.card,
            { backgroundColor: dm.card, borderColor: dm.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: dm.sub }]}>
            1. Quem está realizando o agendamento?
          </Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              onPress={() => setBookedBy('Paciente')}
              activeOpacity={0.7}
              style={[
                styles.toggleBtn,
                bookedBy === 'Paciente'
                  ? { backgroundColor: `${COLORS.primary}18`, borderColor: COLORS.primary }
                  : { backgroundColor: dm.inputBg, borderColor: dm.border },
              ]}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: bookedBy === 'Paciente' ? COLORS.primary : dm.sub },
                ]}
              >
                Eu Mesmo (Paciente)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setBookedBy('Familiar')}
              activeOpacity={0.7}
              style={[
                styles.toggleBtn,
                bookedBy === 'Familiar'
                  ? { backgroundColor: `${COLORS.primary}18`, borderColor: COLORS.primary }
                  : { backgroundColor: dm.inputBg, borderColor: dm.border },
              ]}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: bookedBy === 'Familiar' ? COLORS.primary : dm.sub },
                ]}
              >
                Familiar / Cuidador
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setBookedBy('Profissional')}
              activeOpacity={0.7}
              style={[
                styles.toggleBtn,
                bookedBy === 'Profissional'
                  ? { backgroundColor: 'rgba(38, 77, 140, 0.14)', borderColor: COLORS.secondary }
                  : { backgroundColor: dm.inputBg, borderColor: dm.border },
              ]}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: bookedBy === 'Profissional' ? COLORS.secondary : dm.sub },
                ]}
              >
                Profissional
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        </FadeInItem>

        {/* 2. Formato */}
        <View
          style={[
            styles.card,
            { backgroundColor: dm.card, borderColor: dm.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: dm.sub }]}>
            2. Formato do Atendimento
          </Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              onPress={() => setType('presencial')}
              activeOpacity={0.7}
              style={[
                styles.toggleBtn,
                type === 'presencial'
                  ? { backgroundColor: `${COLORS.primary}18`, borderColor: COLORS.primary }
                  : { backgroundColor: dm.inputBg, borderColor: dm.border },
              ]}
            >
              <Stethoscope size={16} color={type === 'presencial' ? COLORS.primary : dm.sub} />
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: type === 'presencial' ? COLORS.primary : dm.sub },
                ]}
              >
                Presencial UBS
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setType('teleconsulta')}
              activeOpacity={0.7}
              style={[
                styles.toggleBtn,
                type === 'teleconsulta'
                  ? { backgroundColor: 'rgba(38, 77, 140, 0.14)', borderColor: COLORS.secondary }
                  : { backgroundColor: dm.inputBg, borderColor: dm.border },
              ]}
            >
              <Video size={16} color={type === 'teleconsulta' ? COLORS.secondary : dm.sub} />
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: type === 'teleconsulta' ? COLORS.secondary : dm.sub },
                ]}
              >
                Teleconsulta
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. Médico */}
        <View
          style={[
            styles.card,
            { backgroundColor: dm.card, borderColor: dm.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: dm.sub }]}>
            3. Nome do Médico / Profissional
          </Text>
          <TextInput
            value={doctor}
            onChangeText={setDoctor}
            onFocus={keepInputVisible}
            placeholder="Ex: Dra. Juliana Santos"
            placeholderTextColor={dm.sub}
            style={[
              styles.input,
              {
                backgroundColor: dm.inputBg,
                borderColor: dm.border,
                color: dm.text,
              },
            ]}
          />
        </View>

        {/* 4. Especialidade */}
        <View
          style={[
            styles.card,
            { backgroundColor: dm.card, borderColor: dm.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: dm.sub }]}>
            4. Especialidade Médica
          </Text>
          <View style={styles.pillsWrap}>
            {SPECIALTIES.map((spec) => {
              const isSelected = specialty === spec;
              return (
                <TouchableOpacity
                  key={spec}
                  onPress={() => setSpecialty(spec)}
                  activeOpacity={0.7}
                  style={[
                    styles.specPill,
                    {
                      backgroundColor: isSelected ? `${COLORS.primary}18` : dm.inputBg,
                      borderColor: isSelected ? COLORS.primary : dm.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.specPillText,
                      { color: isSelected ? COLORS.primary : dm.sub },
                    ]}
                  >
                    {spec}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 5. Local ou link */}
        {type === 'presencial' && (
          <View
            style={[
              styles.card,
              { backgroundColor: dm.card, borderColor: dm.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: dm.sub }]}>
              5. Local da Consulta
            </Text>
            <TextInput value={selectedLocation} onChangeText={setSelectedLocation} onFocus={keepInputVisible} placeholder="Nome da unidade ou endereço" placeholderTextColor={dm.sub} style={[styles.input, { backgroundColor: dm.inputBg, borderColor: dm.border, color: dm.text }]} />
          </View>
        )}
        {type === 'teleconsulta' && <View style={[styles.card, { backgroundColor: dm.card, borderColor: dm.border }]}>
          <Text style={[styles.sectionTitle, { color: dm.sub }]}>5. Link da Teleconsulta (opcional)</Text>
          <TextInput value={meetingUrl} onChangeText={setMeetingUrl} onFocus={keepInputVisible} placeholder="https://..." autoCapitalize="none" keyboardType="url" placeholderTextColor={dm.sub} style={[styles.input, { backgroundColor: dm.inputBg, borderColor: dm.border, color: dm.text }]} />
        </View>}

        {/* 6. Data & Hora */}
        <View
          style={[
            styles.card,
            { backgroundColor: dm.card, borderColor: dm.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: dm.sub }]}>
            6. Data e Horário
          </Text>
          <View style={[styles.row, width < 380 && styles.rowCompact]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subLabel}>Data (DD/MM/AAAA ou 30112026)</Text>
              <TextInput
                value={date}
                onChangeText={setDate}
                onFocus={keepInputVisible}
                placeholder="DD/MM/AAAA ou 30112026"
                keyboardType="numbers-and-punctuation"
                placeholderTextColor={dm.sub}
                style={[
                  styles.input,
                  {
                    backgroundColor: dm.inputBg,
                    borderColor: dm.border,
                    color: dm.text,
                  },
                ]}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.subLabel}>Horário (HH:MM ou 1100)</Text>
              <TextInput
                value={time}
                onChangeText={setTime}
                onFocus={keepInputVisible}
                placeholder="11:00 ou 1100"
                keyboardType="numbers-and-punctuation"
                placeholderTextColor={dm.sub}
                style={[
                  styles.input,
                  {
                    backgroundColor: dm.inputBg,
                    borderColor: dm.border,
                    color: dm.text,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Confirm Button */}
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
          style={[styles.submitBtn, { backgroundColor: COLORS.primary }]}
        >
          <Text style={styles.submitBtnText}>{saving ? 'Salvando...' : 'Salvar Consulta'}</Text>
          <ArrowRight size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  form: {
    padding: 16,
    gap: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 8,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    fontSize: 13,
    fontWeight: '700',
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  specPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  specPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  locationsList: {
    gap: 8,
    marginTop: 4,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  locName: {
    fontSize: 12,
    fontWeight: '800',
  },
  locAddr: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  rowCompact: { flexDirection: 'column' },
  subLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 18,
    marginTop: 6,
    elevation: 3,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
});
