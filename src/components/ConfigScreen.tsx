import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
} from 'react-native';
import { GameConfig } from '../types';
import { useLanguage, Language } from '../contexts/LanguageContext';

interface ConfigScreenProps {
  onSave: (config: GameConfig) => void;
}

export function ConfigScreen({ onSave }: ConfigScreenProps) {
  const { language, setLanguage, t } = useLanguage();
  const [homeName, setHomeName] = useState('HOME');
  const [guestName, setGuestName] = useState('GUEST');
  const [periodCount, setPeriodCount] = useState(4);
  const [periodDurationMinutes, setPeriodDurationMinutes] = useState(10);
  const [shotClockEnabled, setShotClockEnabled] = useState(true);
  const [overtimeEnabled, setOvertimeEnabled] = useState(true);

  const handleSave = () => {
    onSave({
      homeName: homeName.trim() || 'HOME',
      guestName: guestName.trim() || 'GUEST',
      periodCount,
      periodDurationMinutes,
      shotClockEnabled,
      overtimeEnabled,
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('config.title')}</Text>
      <Text style={styles.subtitle}>{t('config.subtitle')}</Text>

      <View style={styles.card}>
        {/* 言語設定 */}
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>{t('config.language')}</Text>
          <View style={styles.buttonGroup}>
            {(['ja', 'en'] as Language[]).map((lang) => (
              <TouchableOpacity
                key={lang}
                style={[
                  styles.toggleButton,
                  language === lang && styles.toggleButtonActive,
                ]}
                onPress={() => setLanguage(lang)}
              >
                <Text
                  style={[
                    styles.toggleButtonText,
                    language === lang && styles.toggleButtonTextActive,
                  ]}
                >
                  {lang === 'ja' ? '日本語' : 'English'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* チーム名入力 */}
        <View style={styles.row}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('config.homeTeam')}</Text>
            <TextInput
              style={styles.input}
              value={homeName}
              onChangeText={setHomeName}
              placeholder={t('config.homePlaceholder')}
              placeholderTextColor="#555"
              maxLength={12}
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('config.guestTeam')}</Text>
            <TextInput
              style={styles.input}
              value={guestName}
              onChangeText={setGuestName}
              placeholder={t('config.guestPlaceholder')}
              placeholderTextColor="#555"
              maxLength={12}
            />
          </View>
        </View>

        {/* ピリオド数設定 */}
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>{t('config.periodCount')}</Text>
          <View style={styles.buttonGroup}>
            {[1, 2, 3, 4].map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.toggleButton,
                  periodCount === num && styles.toggleButtonActive,
                ]}
                onPress={() => setPeriodCount(num)}
              >
                <Text
                  style={[
                    styles.toggleButtonText,
                    periodCount === num && styles.toggleButtonTextActive,
                  ]}
                >
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ピリオド時間設定 */}
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>{t('config.periodDuration')}</Text>
          <View style={styles.buttonGroup}>
            {[5, 8, 10, 12, 20].map((mins) => (
              <TouchableOpacity
                key={mins}
                style={[
                  styles.toggleButton,
                  periodDurationMinutes === mins && styles.toggleButtonActive,
                ]}
                onPress={() => setPeriodDurationMinutes(mins)}
              >
                <Text
                  style={[
                    styles.toggleButtonText,
                    periodDurationMinutes === mins && styles.toggleButtonTextActive,
                  ]}
                >
                  {mins}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ショットクロック切り替え */}
        <View style={styles.switchRow}>
          <Text style={styles.settingLabel}>{t('config.shotClock')}</Text>
          <Switch
            value={shotClockEnabled}
            onValueChange={setShotClockEnabled}
            trackColor={{ false: '#222', true: '#c084fc' }}
            thumbColor={shotClockEnabled ? '#a855f7' : '#555'}
          />
        </View>

        {/* オーバータイム設定 */}
        <View style={styles.switchRow}>
          <Text style={styles.settingLabel}>{t('config.overtime')}</Text>
          <Switch
            value={overtimeEnabled}
            onValueChange={setOvertimeEnabled}
            trackColor={{ false: '#222', true: '#c084fc' }}
            thumbColor={overtimeEnabled ? '#a855f7' : '#555'}
          />
        </View>
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>{t('config.startMatch')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#050608',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 4,
    textShadowColor: 'rgba(255, 255, 255, 0.2)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#a855f7',
    marginTop: 4,
    marginBottom: 30,
    letterSpacing: 2,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#0d0f14',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  inputContainer: {
    width: '48%',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    marginBottom: 6,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: '#161922',
    color: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: '#374151',
  },
  settingRow: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  toggleButton: {
    flex: 1,
    backgroundColor: '#161922',
    paddingVertical: 8,
    borderRadius: 6,
    marginHorizontal: 3,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  toggleButtonActive: {
    backgroundColor: '#a855f7',
    borderColor: '#c084fc',
  },
  toggleButtonText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '700',
  },
  toggleButtonTextActive: {
    color: '#ffffff',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
  },
  saveButton: {
    marginTop: 30,
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#a855f7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
