import { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { Event } from '../services/eventsService';

interface ConfirmationFormProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (eventId: string, actualParticipants: number) => void;
  onCancel: (eventId: string) => void;
  event: Event | null;
  readOnly?: boolean;
  adminMode?: boolean;
  showAdminActions?: boolean;
  onRestore?: (eventId: string) => void;
  onRejectConfirmed?: (eventId: string) => void;
  onDeleteForever?: (eventId: string) => void;
  onEditRequest?: (event: Event) => void;
}

const EVENT_TYPES: Record<string, string> = {
  rehearsal: 'Репетиция', lesson: 'Занятие', meeting: 'Встреча',
  concert: 'Концерт', contest: 'Конкурс', custom: 'Свой формат',
};

const AUDIENCES: Record<string, string> = {
  members_only: 'Студенты НИЯУ МИФИ',
  all_students: 'Студенты НИЯУ МИФИ и других вузов',
};

const MAX_PARTICIPANTS = 10000;

function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

export default function ConfirmationForm({
  visible, onClose, onConfirm, onCancel, event, readOnly,
  adminMode, showAdminActions, onRestore, onRejectConfirmed, onDeleteForever, onEditRequest,
}: ConfirmationFormProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [actualParticipants, setActualParticipants] = useState('');
  if (!event) return null;

  const expected = event.expectedParticipants;
  const actual = readOnly ? (event.actualParticipants || 0) : (parseInt(actualParticipants) || 0);
  const diff = actual - expected;
  const participantsColor = actual > 0 ? (actual >= expected ? '#27AE60' : '#E74C3C') : '#999';
  const bottomPadding = Math.max(insets.bottom + 10, 20);

  const handleParticipantsChange = (text: string) => {
    // Удаляем всё, кроме цифр
    const cleaned = text.replace(/[^0-9]/g, '');
    // Ограничиваем 4 символами
    const limited = cleaned.slice(0, 4);
    // Проверяем, не превышает ли 10000
    const num = parseInt(limited) || 0;
    if (num > MAX_PARTICIPANTS) {
      setActualParticipants(String(MAX_PARTICIPANTS));
    } else {
      setActualParticipants(limited);
    }
  };

  const handleConfirm = () => {
    const num = parseInt(actualParticipants) || 0;
    if (num <= 0) {
      Alert.alert('Ошибка', 'Укажите количество участников');
      return;
    }
    if (num > MAX_PARTICIPANTS) {
      Alert.alert('Ошибка', `Максимальное число участников: ${MAX_PARTICIPANTS}`);
      return;
    }
    onConfirm(event.id, num);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.modalBg }]}>
          <View style={[styles.header, { borderBottomColor: theme.borderColor }]}>
            <Text style={[styles.headerTitle, { color: theme.textColor }]}>
              {showAdminActions ? 'Управление мероприятием' : readOnly ? 'Информация о мероприятии' : 'Подтверждение мероприятия'}
            </Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.closeButton}>✕</Text></TouchableOpacity>
          </View>
          <ScrollView style={styles.form} contentContainerStyle={{ paddingBottom: bottomPadding }}>
            {event.status === 'confirmed' && <View style={[styles.statusBanner, { backgroundColor: '#27AE60' }]}><Text style={styles.statusBannerText}>✓ Подтверждено</Text></View>}
            {event.status === 'cancelled' && <View style={[styles.statusBanner, { backgroundColor: '#95A5A6' }]}><Text style={styles.statusBannerText}>Отклонено</Text></View>}

            <View style={[styles.infoBlock, { borderBottomColor: theme.borderColor }]}>
              <View style={[styles.colorDot, { backgroundColor: event.unionColor }]} />
              <View><Text style={[styles.eventTitle, { color: theme.textColor }]}>{event.title}</Text><Text style={[styles.unionName, { color: theme.subTextColor }]}>{event.unionName}</Text></View>
            </View>

            {event.parentEventTitle && <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>В рамках:</Text><Text style={[styles.infoValue, { color: '#4A90D9' }]}>{event.parentEventTitle}</Text></View>}
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Тип:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{EVENT_TYPES[event.type] || event.type}</Text></View>
            {event.type === 'custom' && event.customDescription && <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Описание:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.customDescription}</Text></View>}
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Дата:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{formatDate(event.startDate)}{event.endDate !== event.startDate ? ` — ${formatDate(event.endDate)}` : ''}</Text></View>
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Время:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.timeOfDay}</Text></View>
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Место:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.location}</Text></View>
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Уровень:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.level}</Text></View>
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Формат:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.format}</Text></View>
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Тип участников:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{AUDIENCES[event.audience] || event.audience}</Text></View>
            <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Ожидалось:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{expected} чел.</Text></View>

            {readOnly ? (
              <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Фактически:</Text><Text style={[styles.infoValue, { color: participantsColor, fontWeight: 'bold' }]}>{actual} чел.{actual !== expected && <Text style={{ fontWeight: 'normal' }}> ({actual > expected ? '+' : ''}{diff})</Text>}</Text></View>
            ) : (
              <>
                <Text style={[styles.label, { color: theme.subTextColor }]}>Фактическое число участников *</Text>
                <TextInput 
                  style={[styles.input, { borderColor: theme.inputBorder, color: theme.textColor }]} 
                  placeholder="Введите число" 
                  placeholderTextColor={theme.subTextColor} 
                  keyboardType="numeric" 
                  value={actualParticipants} 
                  onChangeText={handleParticipantsChange}
                  maxLength={4}
                />
                {actual > 0 && <Text style={[styles.diffText, { color: participantsColor }]}>{actual >= expected ? `+${diff} (больше ожидаемого)` : `${diff} (меньше ожидаемого)`}</Text>}
              </>
            )}

            {adminMode && event.budgetPlanned != null && <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>💰 Бюджет план:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.budgetPlanned} ₽</Text></View>}
            {adminMode && event.budgetSpent != null && <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>💸 Бюджет факт:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{event.budgetSpent} ₽</Text></View>}
            {event.confirmedAt && <View style={[styles.infoRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.infoLabel}>Подтверждено:</Text><Text style={[styles.infoValue, { color: theme.textColor }]}>{new Date(event.confirmedAt).toLocaleString('ru-RU')}</Text></View>}

            {!readOnly && !adminMode && (
              <>
                <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}><Text style={styles.confirmButtonText}>✅ Подтвердить проведение</Text></TouchableOpacity>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { Alert.alert('Отклонить', 'Вы уверены?', [{ text: 'Нет', style: 'cancel' }, { text: 'Да, отклонить', style: 'destructive', onPress: () => onCancel(event.id) }]); }}><Text style={styles.cancelButtonText}>❌ Мероприятие не состоялось</Text></TouchableOpacity>
              </>
            )}
            {!readOnly && adminMode && (
              <>
                <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}><Text style={styles.confirmButtonText}>✅ Подтвердить</Text></TouchableOpacity>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { Alert.alert('Отклонить', 'Вы уверены?', [{ text: 'Нет', style: 'cancel' }, { text: 'Да, отклонить', style: 'destructive', onPress: () => onCancel(event.id) }]); }}><Text style={styles.cancelButtonText}>❌ Отклонить</Text></TouchableOpacity>
                {onEditRequest && <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#4A90D9' }]} onPress={() => { onClose(); onEditRequest(event); }}><Text style={styles.adminActionText}>✏️ Редактировать мероприятие</Text></TouchableOpacity>}
              </>
            )}
            {showAdminActions && (
              <>
                {onEditRequest && <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#4A90D9' }]} onPress={() => { onClose(); onEditRequest(event); }}><Text style={styles.adminActionText}>✏️ Редактировать мероприятие</Text></TouchableOpacity>}
                {event.status === 'cancelled' && onRestore && <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#F39C12' }]} onPress={() => onRestore(event.id)}><Text style={styles.adminActionText}>🔄 Восстановить (в ожидание)</Text></TouchableOpacity>}
                {event.status === 'confirmed' && onRejectConfirmed && <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#E74C3C' }]} onPress={() => onRejectConfirmed(event.id)}><Text style={styles.adminActionText}>❌ Отклонить</Text></TouchableOpacity>}
                {onDeleteForever && <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#C0392B' }]} onPress={() => onDeleteForever(event.id)}><Text style={styles.adminActionText}>🗑 Удалить навсегда</Text></TouchableOpacity>}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  closeButton: { fontSize: 22, color: '#999', padding: 4 },
  form: { padding: 16 },
  statusBanner: { padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 16 },
  statusBannerText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  infoBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1 },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  eventTitle: { fontSize: 17, fontWeight: 'bold' },
  unionName: { fontSize: 13, marginTop: 2 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1 },
  infoLabel: { fontSize: 14, color: '#999', flex: 1 },
  infoValue: { fontSize: 14, fontWeight: '500', flex: 2, textAlign: 'right' },
  label: { fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16, textAlign: 'center' },
  diffText: { textAlign: 'center', marginTop: 8, fontSize: 14, fontWeight: '600' },
  confirmButton: { backgroundColor: '#27AE60', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  confirmButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4, borderWidth: 1, borderColor: '#E74C3C' },
  cancelButtonText: { color: '#E74C3C', fontSize: 16 },
  adminActionBtn: { padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  adminActionText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
});