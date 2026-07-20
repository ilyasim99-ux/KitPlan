import { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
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

function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

export default function ConfirmationForm({
  visible, onClose, onConfirm, onCancel, event, readOnly,
  adminMode, showAdminActions, onRestore, onRejectConfirmed, onDeleteForever, onEditRequest,
}: ConfirmationFormProps) {
  const [actualParticipants, setActualParticipants] = useState('');

  if (!event) return null;

  const expected = event.expectedParticipants;
  const actual = readOnly ? (event.actualParticipants || 0) : (parseInt(actualParticipants) || 0);
  const diff = actual - expected;
  const participantsColor = actual > 0 ? (actual >= expected ? '#27AE60' : '#E74C3C') : '#999';

  const handleConfirm = () => {
    if (!actualParticipants || parseInt(actualParticipants) <= 0) {
      Alert.alert('Ошибка', 'Укажите фактическое количество участников');
      return;
    }
    onConfirm(event.id, parseInt(actualParticipants));
  };

  const handleCancelEvent = () => {
    Alert.alert('Отклонить мероприятие', 'Вы уверены?', [
      { text: 'Нет', style: 'cancel' },
      { text: 'Да, отклонить', style: 'destructive', onPress: () => onCancel(event.id) },
    ]);
  };

  const getStatusBadge = () => {
    if (event.status === 'confirmed') return { text: '✓ Подтверждено', color: '#27AE60' };
    if (event.status === 'cancelled') return { text: 'Отклонено', color: '#95A5A6' };
    return null;
  };

  const statusBadge = getStatusBadge();

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {showAdminActions ? 'Управление мероприятием' : readOnly ? 'Информация о мероприятии' : 'Подтверждение мероприятия'}
            </Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.closeButton}>✕</Text></TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            {statusBadge && (
              <View style={[styles.statusBanner, { backgroundColor: statusBadge.color }]}>
                <Text style={styles.statusBannerText}>{statusBadge.text}</Text>
              </View>
            )}

            <View style={styles.infoBlock}>
              <View style={[styles.colorDot, { backgroundColor: event.unionColor }]} />
              <View>
                <Text style={styles.eventTitle}>{event.title}</Text>
                <Text style={styles.unionName}>{event.unionName}</Text>
              </View>
            </View>

            {event.parentEventTitle && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>В рамках:</Text>
                <Text style={[styles.infoValue, { color: '#4A90D9' }]}>{event.parentEventTitle}</Text>
              </View>
            )}

            <View style={styles.infoRow}><Text style={styles.infoLabel}>Тип:</Text><Text style={styles.infoValue}>{EVENT_TYPES[event.type] || event.type}</Text></View>
            {event.type === 'custom' && event.customDescription && <View style={styles.infoRow}><Text style={styles.infoLabel}>Описание:</Text><Text style={styles.infoValue}>{event.customDescription}</Text></View>}
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Дата:</Text><Text style={styles.infoValue}>{formatDate(event.startDate)}{event.endDate !== event.startDate ? ` — ${formatDate(event.endDate)}` : ''}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Время:</Text><Text style={styles.infoValue}>{event.timeOfDay}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Место:</Text><Text style={styles.infoValue}>{event.location}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Уровень:</Text><Text style={styles.infoValue}>{event.level}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Формат:</Text><Text style={styles.infoValue}>{event.format}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Тип участников:</Text><Text style={styles.infoValue}>{AUDIENCES[event.audience] || event.audience}</Text></View>
            <View style={styles.infoRow}><Text style={styles.infoLabel}>Ожидалось:</Text><Text style={styles.infoValue}>{expected} чел.</Text></View>

            {readOnly ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Фактически:</Text>
                <Text style={[styles.infoValue, { color: participantsColor, fontWeight: 'bold' }]}>
                  {actual} чел.{actual !== expected && <Text style={{ fontWeight: 'normal' }}> ({actual > expected ? '+' : ''}{diff})</Text>}
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.label}>Фактическое число участников *</Text>
                <TextInput style={styles.input} placeholder="Введите число" placeholderTextColor="#999" keyboardType="numeric" value={actualParticipants} onChangeText={setActualParticipants} />
                {actual > 0 && <Text style={[styles.diffText, { color: participantsColor }]}>{actual >= expected ? `+${diff} (больше ожидаемого)` : `${diff} (меньше ожидаемого)`}</Text>}
              </>
            )}

            {/* Бюджет */}
            {(adminMode || event.budgetPlanned != null) && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>💰 Бюджет план:</Text>
                <Text style={styles.infoValue}>{event.budgetPlanned != null ? `${event.budgetPlanned} ₽` : '0 ₽'}</Text>
              </View>
            )}
            {(adminMode || event.budgetSpent != null) && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>💸 Бюджет факт:</Text>
                <Text style={styles.infoValue}>{event.budgetSpent != null ? `${event.budgetSpent} ₽` : '—'}</Text>
              </View>
            )}

            {event.confirmedAt && (
              <View style={styles.infoRow}><Text style={styles.infoLabel}>Подтверждено:</Text><Text style={styles.infoValue}>{new Date(event.confirmedAt).toLocaleString('ru-RU')}</Text></View>
            )}

            {!readOnly && !adminMode && (
              <>
                <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}><Text style={styles.confirmButtonText}>✅ Подтвердить проведение</Text></TouchableOpacity>
                <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEvent}><Text style={styles.cancelButtonText}>❌ Мероприятие не состоялось</Text></TouchableOpacity>
              </>
            )}

            {!readOnly && adminMode && (
              <>
                <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}><Text style={styles.confirmButtonText}>✅ Подтвердить</Text></TouchableOpacity>
                <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEvent}><Text style={styles.cancelButtonText}>❌ Отклонить</Text></TouchableOpacity>
                {onEditRequest && (
                  <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#4A90D9' }]} onPress={() => { onClose(); onEditRequest(event); }}>
                    <Text style={styles.adminActionText}>✏️ Редактировать мероприятие</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            {showAdminActions && (
              <>
                {onEditRequest && (
                  <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#4A90D9' }]} onPress={() => { onClose(); onEditRequest(event); }}>
                    <Text style={styles.adminActionText}>✏️ Редактировать мероприятие</Text>
                  </TouchableOpacity>
                )}
                {event.status === 'cancelled' && onRestore && (
                  <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#F39C12' }]} onPress={() => onRestore(event.id)}>
                    <Text style={styles.adminActionText}>🔄 Восстановить (в ожидание)</Text>
                  </TouchableOpacity>
                )}
                {event.status === 'confirmed' && onRejectConfirmed && (
                  <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#E74C3C' }]} onPress={() => onRejectConfirmed(event.id)}>
                    <Text style={styles.adminActionText}>❌ Отклонить</Text>
                  </TouchableOpacity>
                )}
                {onDeleteForever && (
                  <TouchableOpacity style={[styles.adminActionBtn, { backgroundColor: '#C0392B' }]} onPress={() => onDeleteForever(event.id)}>
                    <Text style={styles.adminActionText}>🗑 Удалить навсегда</Text>
                  </TouchableOpacity>
                )}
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
  container: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#2C3E50' },
  closeButton: { fontSize: 22, color: '#999', padding: 4 },
  form: { padding: 16 },
  statusBanner: { padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 16 },
  statusBannerText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  infoBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  eventTitle: { fontSize: 17, fontWeight: 'bold', color: '#2C3E50' },
  unionName: { fontSize: 13, color: '#7F8C8D', marginTop: 2 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8F8F8' },
  infoLabel: { fontSize: 14, color: '#999', flex: 1 },
  infoValue: { fontSize: 14, color: '#2C3E50', fontWeight: '500', flex: 2, textAlign: 'right' },
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginTop: 20, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 12, fontSize: 16, textAlign: 'center', color: '#333' },
  diffText: { textAlign: 'center', marginTop: 8, fontSize: 14, fontWeight: '600' },
  confirmButton: { backgroundColor: '#27AE60', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  confirmButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12, marginBottom: 20, borderWidth: 1, borderColor: '#E74C3C' },
  cancelButtonText: { color: '#E74C3C', fontSize: 16 },
  adminActionBtn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  adminActionText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
});