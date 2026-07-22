import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { Event } from '../services/eventsService';

interface EventFormProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: any) => void;
  onDelete?: (eventId: string) => void;
  onCopy?: (event: Event, dates: string[]) => void;
  initialDate?: string;
  userColor?: string;
  editEvent?: Event | null;
  existingEvents: Event[];
  currentUserId?: string;
  isAdmin?: boolean;
  allEvents?: Event[];
}

const EVENT_TYPES = [
  { key: 'rehearsal', label: 'Репетиция' },
  { key: 'lesson', label: 'Занятие' },
  { key: 'meeting', label: 'Встреча' },
  { key: 'concert', label: 'Концерт' },
  { key: 'contest', label: 'Конкурс' },
  { key: 'custom', label: 'Свой формат' },
];

const LEVELS = ['Внутренний', 'Региональный', 'Федеральный', 'Международный'];
const FORMATS = ['Очно', 'Заочно', 'Онлайн'];
const AUDIENCES = [
  { key: 'members_only', label: 'Студенты НИЯУ МИФИ' },
  { key: 'all_students', label: 'Студенты НИЯУ МИФИ и других вузов' },
];

const LOCATIONS = [
  'Актовый зал', 'Актовый зал (Каширское ш. 64)', 'Квант', 'Репетиционная база',
  'СОЛ "Волга"', 'Столовая №3', 'Студенческий офис', 'Читальный зал библиотеки',
  'Коворкинг читального зала библиотеки', 'Точка кипения', 'Холодильный переулок',
  'Читальный зал общежития №3', 'Читальный зал общежития №4', 'Читальный зал общежития №9', 'Другое',
];

const ALL_UNIONS = [
  { id: '1', name: 'Театральная студия "Маска"', color: '#E74C3C' },
  { id: '2', name: 'Хор "Гармония"', color: '#3498DB' },
  { id: '3', name: 'Танцевальный коллектив "Ритм"', color: '#2ECC71' },
  { id: '4', name: 'Инструментальный ансамбль', color: '#F39C12' },
  { id: '5', name: 'Команда КВН', color: '#9B59B6' },
];

function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

function unformatDate(dateStr: string): string {
  const parts = dateStr.split('.');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
}

function getTypeLabel(type: string): string {
  return EVENT_TYPES.find(t => t.key === type)?.label || type;
}

const MAX_CUSTOM_DESC_LENGTH = 500;
const MAX_LOCATION_LENGTH = 100;
const MAX_PARTICIPANTS = 999999;
const MAX_BUDGET = 999999999999;

export default function EventForm({
  visible, onClose, onSave, onDelete, onCopy,
  initialDate, editEvent, existingEvents,
  currentUserId, isAdmin, allEvents, userColor,
}: EventFormProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [type, setType] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [level, setLevel] = useState('');
  const [format, setFormat] = useState('');
  const [timeFrom, setTimeFrom] = useState('');
  const [timeTo, setTimeTo] = useState('');
  const [location, setLocation] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [participants, setParticipants] = useState('');
  const [audience, setAudience] = useState('');
  const [startDate, setStartDate] = useState(initialDate ? formatDate(initialDate) : '');
  const [endDate, setEndDate] = useState(initialDate ? formatDate(initialDate) : '');
  const [parentEventId, setParentEventId] = useState('');
  const [selectedUnionId, setSelectedUnionId] = useState('');
  const [budgetPlanned, setBudgetPlanned] = useState('');
  const [budgetSpent, setBudgetSpent] = useState('');
  const [showParentPicker, setShowParentPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showUnionPicker, setShowUnionPicker] = useState(false);
  const [showCopyCalendar, setShowCopyCalendar] = useState(false);
  const [copyDates, setCopyDates] = useState<Record<string, any>>({});

  const [isStartDatePickerVisible, setStartDatePickerVisible] = useState(false);
  const [isEndDatePickerVisible, setEndDatePickerVisible] = useState(false);
  const [isTimeFromPickerVisible, setTimeFromPickerVisible] = useState(false);
  const [isTimeToPickerVisible, setTimeToPickerVisible] = useState(false);

  const isEditing = !!editEvent;
  const isReadOnly = isEditing && !isAdmin && editEvent?.unionId !== currentUserId;
  const canDelete = isEditing && (isAdmin || editEvent?.unionId === currentUserId);
  const canCopy = isEditing && (isAdmin || editEvent?.unionId === currentUserId);
  const isCompleted = editEvent?.status === 'confirmed' || editEvent?.status === 'completed' || editEvent?.status === 'cancelled';

  const effectiveUnionId = isAdmin ? (selectedUnionId || (editEvent?.unionId || currentUserId)) : currentUserId;
  const availableParents = (allEvents || []).filter(e => e.unionId === effectiveUnionId && e.id !== editEvent?.id && !e.parentEventId);
  const selectedParent = availableParents.find(e => e.id === parentEventId);
  const selectedUnion = ALL_UNIONS.find(u => u.id === effectiveUnionId);
  
  // ИСПРАВЛЕНО: приоритет цветов — selectedUnion (для админа) → editEvent (при редактировании) → userColor (для обычного пользователя) → '#000'
  const unionColor = selectedUnion?.color || editEvent?.unionColor || userColor || '#000';

  console.log('🟡 EventForm userColor prop:', userColor);
  console.log('🟡 effectiveUnionId:', effectiveUnionId);
  console.log('🟡 selectedUnion:', selectedUnion);
  console.log('🟡 unionColor:', unionColor);

  useEffect(() => {
    if (editEvent) {
      setType(editEvent.type); setCustomDesc((editEvent.customDescription || '').slice(0, MAX_CUSTOM_DESC_LENGTH));
      setLevel(editEvent.level); setFormat(editEvent.format);
      if (editEvent.timeOfDay && editEvent.timeOfDay.includes('-')) {
        const [from, to] = editEvent.timeOfDay.split('-');
        setTimeFrom(from.trim()); setTimeTo(to.trim());
      } else { setTimeFrom(editEvent.timeOfDay || ''); setTimeTo(''); }
      const loc = editEvent.location || '';
      setLocation(LOCATIONS.includes(loc) ? loc : 'Другое');
      setCustomLocation(LOCATIONS.includes(loc) ? '' : loc.slice(0, MAX_LOCATION_LENGTH));
      setParticipants(String(Math.min(editEvent.expectedParticipants, MAX_PARTICIPANTS)));
      setAudience(editEvent.audience);
      setStartDate(formatDate(editEvent.startDate));
      setEndDate(formatDate(editEvent.endDate));
      setParentEventId(editEvent.parentEventId || '');
      setSelectedUnionId(editEvent.unionId || '');
      setBudgetPlanned(editEvent.budgetPlanned != null ? String(Math.min(editEvent.budgetPlanned, MAX_BUDGET)) : '0');
      setBudgetSpent(editEvent.budgetSpent != null ? String(Math.min(editEvent.budgetSpent, MAX_BUDGET)) : '');
    } else {
      setType(''); setCustomDesc(''); setLevel(''); setFormat('');
      setTimeFrom(''); setTimeTo(''); setLocation(''); setCustomLocation('');
      setParticipants(''); setAudience('');
      setStartDate(initialDate ? formatDate(initialDate) : '');
      setEndDate(initialDate ? formatDate(initialDate) : '');
      setParentEventId(''); setSelectedUnionId('');
      setBudgetPlanned('0'); setBudgetSpent('');
    }
  }, [editEvent, initialDate]);

  const actualLocation = location === 'Другое' ? customLocation.trim() : location;

  const checkConflict = (): boolean => {
    const sDate = unformatDate(startDate);
    const eDate = unformatDate(endDate);
    for (const ev of existingEvents) {
      if (editEvent && ev.id === editEvent.id) continue;
      if (sDate <= ev.endDate && eDate >= ev.startDate) {
        if (ev.location.toLowerCase().trim() === actualLocation.toLowerCase().trim()) {
          if (timeFrom && timeTo && ev.timeOfDay?.includes('-')) {
            const [ef, et] = ev.timeOfDay.split('-').map(t => t.trim());
            if (timeFrom < et && timeTo > ef) return true;
          } else if (timeFrom && !ev.timeOfDay) return true;
        }
      }
    }
    return false;
  };

  const handleSave = () => {
    if (!startDate) { Alert.alert('Ошибка', 'Выберите дату начала'); return; }
    if (!endDate) { Alert.alert('Ошибка', 'Выберите дату окончания'); return; }
    if (unformatDate(startDate) > unformatDate(endDate)) { Alert.alert('Ошибка', 'Дата начала не может быть позже даты окончания'); return; }
    if (isAdmin && !isEditing && !selectedUnionId) { Alert.alert('Ошибка', 'Выберите объединение'); return; }
    if (!type) { Alert.alert('Ошибка', 'Выберите тип'); return; }
    if (type === 'custom' && !customDesc.trim()) { Alert.alert('Ошибка', 'Опишите формат'); return; }
    if (customDesc.length > MAX_CUSTOM_DESC_LENGTH) { Alert.alert('Ошибка', `Описание не должно превышать ${MAX_CUSTOM_DESC_LENGTH} символов`); return; }
    if (!level) { Alert.alert('Ошибка', 'Выберите уровень'); return; }
    if (!format) { Alert.alert('Ошибка', 'Выберите формат'); return; }
    if (!timeFrom) { Alert.alert('Ошибка', 'Выберите время начала'); return; }
    if (!timeTo) { Alert.alert('Ошибка', 'Выберите время окончания'); return; }
    if (!location) { Alert.alert('Ошибка', 'Выберите место'); return; }
    if (location === 'Другое' && !customLocation.trim()) { Alert.alert('Ошибка', 'Укажите место'); return; }
    if (customLocation.length > MAX_LOCATION_LENGTH) { Alert.alert('Ошибка', `Место не должно превышать ${MAX_LOCATION_LENGTH} символов`); return; }
    if (!participants || parseInt(participants) <= 0) { Alert.alert('Ошибка', 'Укажите количество участников'); return; }
    if (parseInt(participants) > MAX_PARTICIPANTS) { Alert.alert('Ошибка', `Максимальное число участников: ${MAX_PARTICIPANTS.toLocaleString()}`); return; }
    if (!audience) { Alert.alert('Ошибка', 'Выберите тип участников'); return; }
    if (budgetPlanned && parseFloat(budgetPlanned) > MAX_BUDGET) { Alert.alert('Ошибка', `Бюджет не должен превышать ${MAX_BUDGET.toLocaleString()} ₽`); return; }
    if (budgetSpent && parseFloat(budgetSpent) > MAX_BUDGET) { Alert.alert('Ошибка', `Бюджет не должен превышать ${MAX_BUDGET.toLocaleString()} ₽`); return; }
    if (checkConflict()) { Alert.alert('Конфликт', 'На эту дату, время и место уже запланировано мероприятие.'); return; }

    // ИСПРАВЛЕНО: используем unionColor вместо selectedUnion?.color || editEvent?.unionColor || '#000'
    const finalUnionColor = parentEventId && selectedParent ? selectedParent.unionColor : unionColor;
    
    console.log('🔴 handleSave finalUnionColor:', finalUnionColor);
    console.log('🔴 parentEventId:', parentEventId);
    console.log('🔴 selectedParent?.unionColor:', selectedParent?.unionColor);
    
    onSave({
      id: editEvent?.id, unionId: effectiveUnionId, unionName: selectedUnion?.name || editEvent?.unionName || '',
      unionColor: finalUnionColor, type, customDescription: type === 'custom' ? customDesc : undefined,
      level, format, timeOfDay: `${timeFrom} - ${timeTo}`, location: actualLocation,
      expectedParticipants: parseInt(participants) || 0, audience,
      startDate: unformatDate(startDate), endDate: unformatDate(endDate),
      parentEventId: parentEventId || undefined, parentEventTitle: selectedParent?.title || undefined,
      budgetPlanned: parseFloat(budgetPlanned) || 0, budgetSpent: budgetSpent ? parseFloat(budgetSpent) : undefined,
    });
  };

  const handleCopyToDates = () => {
    const selectedDates = Object.keys(copyDates).filter(d => copyDates[d].selected);
    if (selectedDates.length === 0) { Alert.alert('Выберите даты', 'Выберите хотя бы одну дату для копирования'); return; }
    if (editEvent && onCopy) { onCopy(editEvent, selectedDates); setShowCopyCalendar(false); setCopyDates({}); onClose(); }
  };

  const handleDelete = () => {
    Alert.alert('Удалить', 'Вы уверены?', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => { if (editEvent && onDelete) onDelete(editEvent.id); } },
    ]);
  };

  const bottomPadding = Math.max(insets.bottom + 10, 20);

  if (isReadOnly && editEvent) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={[styles.container, { backgroundColor: theme.modalBg }]}>
            <View style={[styles.header, { borderBottomColor: theme.borderColor }]}>
              <Text style={[styles.headerTitle, { color: theme.textColor }]}>Просмотр</Text>
              <TouchableOpacity onPress={onClose}><Text style={styles.closeButton}>✕</Text></TouchableOpacity>
            </View>
            <KeyboardAwareScrollView style={styles.form} contentContainerStyle={{ paddingBottom: bottomPadding }}>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}>
                <Text style={styles.readOnlyLabel}>Объединение:</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[styles.colorDot, { backgroundColor: editEvent.unionColor }]} /><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.unionName}</Text></View>
              </View>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Дата:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{formatDate(editEvent.startDate)}{editEvent.endDate !== editEvent.startDate ? ` — ${formatDate(editEvent.endDate)}` : ''}</Text></View>
              {editEvent.parentEventTitle && <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>В рамках:</Text><Text style={[styles.readOnlyValue, { color: '#4A90D9' }]}>{editEvent.parentEventTitle}</Text></View>}
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Тип:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{getTypeLabel(editEvent.type)}</Text></View>
              {editEvent.type === 'custom' && editEvent.customDescription && <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Описание:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.customDescription}</Text></View>}
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Уровень:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.level}</Text></View>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Формат:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.format}</Text></View>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Время:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.timeOfDay || '—'}</Text></View>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Место:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.location}</Text></View>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Участников:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.expectedParticipants}</Text></View>
              <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Тип участников:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{AUDIENCES.find(a => a.key === editEvent.audience)?.label}</Text></View>
              {isAdmin && editEvent.budgetPlanned != null && <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Бюджет план:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.budgetPlanned} ₽</Text></View>}
              {isAdmin && editEvent.budgetSpent != null && <View style={[styles.readOnlyRow, { borderBottomColor: theme.borderColor }]}><Text style={styles.readOnlyLabel}>Бюджет факт:</Text><Text style={[styles.readOnlyValue, { color: theme.textColor }]}>{editEvent.budgetSpent} ₽</Text></View>}
            </KeyboardAwareScrollView>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.modalBg }]}>
          <View style={[styles.header, { borderBottomColor: theme.borderColor }]}>
            <Text style={[styles.headerTitle, { color: theme.textColor }]}>{isEditing ? 'Редактирование' : 'Новое мероприятие'}</Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.closeButton}>✕</Text></TouchableOpacity>
          </View>
          <KeyboardAwareScrollView style={styles.form} contentContainerStyle={{ paddingBottom: bottomPadding }} extraScrollHeight={20} enableOnAndroid>
            {isAdmin && !isEditing && (
              <>
                <Text style={[styles.label, { color: theme.subTextColor }]}>Объединение *</Text>
                <TouchableOpacity style={[styles.dateButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setShowUnionPicker(true)}>
                  <Text style={[styles.dateButtonText, !selectedUnionId && { color: theme.subTextColor }, { color: theme.textColor }]}>{selectedUnion ? selectedUnion.name : 'Выберите объединение'}</Text>
                </TouchableOpacity>
              </>
            )}
            <Text style={[styles.label, { color: theme.subTextColor }]}>Дата начала *</Text>
            <TouchableOpacity style={[styles.dateButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setStartDatePickerVisible(true)}>
              <Text style={[styles.dateButtonText, !startDate && { color: theme.subTextColor }, { color: theme.textColor }]}>{startDate || 'Выберите дату'}</Text>
            </TouchableOpacity>
            <Text style={[styles.label, { color: theme.subTextColor }]}>Дата окончания *</Text>
            <TouchableOpacity style={[styles.dateButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setEndDatePickerVisible(true)}>
              <Text style={[styles.dateButtonText, !endDate && { color: theme.subTextColor }, { color: theme.textColor }]}>{endDate || 'Выберите дату'}</Text>
            </TouchableOpacity>
            <Text style={[styles.label, { color: theme.subTextColor }]}>В рамках мероприятия</Text>
            <TouchableOpacity style={[styles.dateButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setShowParentPicker(true)}>
              <Text style={[styles.dateButtonText, !parentEventId && { color: theme.subTextColor }, { color: theme.textColor }]}>{selectedParent ? selectedParent.title : 'Не выбрано'}</Text>
            </TouchableOpacity>
            {parentEventId && <TouchableOpacity style={{ marginTop: 4 }} onPress={() => setParentEventId('')}><Text style={{ color: '#E74C3C', fontSize: 12 }}>✕ Сбросить</Text></TouchableOpacity>}
            <Text style={[styles.label, { color: theme.subTextColor }]}>Тип мероприятия *</Text>
            <View style={styles.chipContainer}>{EVENT_TYPES.map(t => (
              <TouchableOpacity key={t.key} style={[styles.chip, type === t.key && styles.chipActive]} onPress={() => setType(type === t.key ? '' : t.key)}>
                <Text style={[styles.chipText, type === t.key && styles.chipTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}</View>
            {type === 'custom' && (
              <>
                <Text style={[styles.label, { color: theme.subTextColor }]}>Описание формата *</Text>
                <TextInput style={[styles.input, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg, color: theme.textColor }]} placeholder="Опишите формат" placeholderTextColor={theme.subTextColor} value={customDesc} onChangeText={setCustomDesc} maxLength={MAX_CUSTOM_DESC_LENGTH} />
              </>
            )}
            <Text style={[styles.label, { color: theme.subTextColor }]}>Уровень *</Text>
            <View style={styles.chipContainer}>{LEVELS.map(l => (
              <TouchableOpacity key={l} style={[styles.chip, level === l && styles.chipActive]} onPress={() => setLevel(level === l ? '' : l)}>
                <Text style={[styles.chipText, level === l && styles.chipTextActive]}>{l}</Text>
              </TouchableOpacity>
            ))}</View>
            <Text style={[styles.label, { color: theme.subTextColor }]}>Формат *</Text>
            <View style={styles.chipContainer}>{FORMATS.map(f => (
              <TouchableOpacity key={f} style={[styles.chip, format === f && styles.chipActive]} onPress={() => setFormat(format === f ? '' : f)}>
                <Text style={[styles.chipText, format === f && styles.chipTextActive]}>{f}</Text>
              </TouchableOpacity>
            ))}</View>
            <Text style={[styles.label, { color: theme.subTextColor }]}>Время *</Text>
            <View style={styles.timeRow}>
              <TouchableOpacity style={[styles.timeButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setTimeFromPickerVisible(true)}>
                <Text style={[styles.dateButtonText, !timeFrom && { color: theme.subTextColor }, { color: theme.textColor }]}>{timeFrom || 'с'}</Text>
              </TouchableOpacity>
              <Text style={[styles.timeSeparator, { color: theme.subTextColor }]}>—</Text>
              <TouchableOpacity style={[styles.timeButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setTimeToPickerVisible(true)}>
                <Text style={[styles.dateButtonText, !timeTo && { color: theme.subTextColor }, { color: theme.textColor }]}>{timeTo || 'по'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.label, { color: theme.subTextColor }]}>Место *</Text>
            <TouchableOpacity style={[styles.dateButton, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg }]} onPress={() => setShowLocationPicker(true)}>
              <Text style={[styles.dateButtonText, !location && { color: theme.subTextColor }, { color: theme.textColor }]}>{location === 'Другое' ? `Другое: ${customLocation || ''}` : location || 'Выберите место'}</Text>
            </TouchableOpacity>
            {location === 'Другое' && (
              <TextInput style={[styles.input, { marginTop: 8, borderColor: theme.inputBorder, backgroundColor: theme.inputBg, color: theme.textColor }]} placeholder="Введите место" placeholderTextColor={theme.subTextColor} value={customLocation} onChangeText={setCustomLocation} maxLength={MAX_LOCATION_LENGTH} />
            )}
            <Text style={[styles.label, { color: theme.subTextColor }]}>Ожидаемое количество участников *</Text>
            <TextInput style={[styles.input, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg, color: theme.textColor }]} placeholder="Число" placeholderTextColor={theme.subTextColor} keyboardType="numeric" value={participants} onChangeText={setParticipants} maxLength={6} />
            {isAdmin && (
              <>
                <Text style={[styles.label, { color: theme.subTextColor }]}>Бюджет плановый (₽)</Text>
                <TextInput style={[styles.input, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg, color: theme.textColor }]} placeholder="0" placeholderTextColor={theme.subTextColor} keyboardType="numeric" value={budgetPlanned} onChangeText={setBudgetPlanned} maxLength={12} />
                {isCompleted && (
                  <>
                    <Text style={[styles.label, { color: theme.subTextColor }]}>Бюджет фактический (₽)</Text>
                    <TextInput style={[styles.input, { borderColor: theme.inputBorder, backgroundColor: theme.inputBg, color: theme.textColor }]} placeholder="Сумма" placeholderTextColor={theme.subTextColor} keyboardType="numeric" value={budgetSpent} onChangeText={setBudgetSpent} maxLength={12} />
                  </>
                )}
              </>
            )}
            <Text style={[styles.label, { color: theme.subTextColor }]}>Тип участников *</Text>
            <View style={styles.chipContainer}>{AUDIENCES.map(a => (
              <TouchableOpacity key={a.key} style={[styles.chip, audience === a.key && styles.chipActive]} onPress={() => setAudience(audience === a.key ? '' : a.key)}>
                <Text style={[styles.chipText, audience === a.key && styles.chipTextActive]} numberOfLines={2}>{a.label}</Text>
              </TouchableOpacity>
            ))}</View>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}><Text style={styles.saveButtonText}>{isEditing ? 'Сохранить' : 'Сохранить мероприятие'}</Text></TouchableOpacity>
            {canCopy && <TouchableOpacity style={styles.copyButton} onPress={() => setShowCopyCalendar(true)}><Text style={styles.copyButtonText}>📋 Копировать на другие дни</Text></TouchableOpacity>}
            {canDelete && <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}><Text style={styles.deleteButtonText}>🗑 Удалить</Text></TouchableOpacity>}
          </KeyboardAwareScrollView>

          <Modal visible={showUnionPicker} transparent animationType="fade">
            <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowUnionPicker(false)}>
              <View style={[styles.pickerSheet, { backgroundColor: theme.modalBg }]}><Text style={[styles.pickerTitle, { color: theme.textColor }]}>Выберите объединение</Text>
                <ScrollView style={{ maxHeight: 300 }}>{ALL_UNIONS.map(u => (
                  <TouchableOpacity key={u.id} style={[styles.pickerItem, selectedUnionId === u.id && styles.pickerItemActive]} onPress={() => { setSelectedUnionId(u.id); setShowUnionPicker(false); }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[styles.colorDot, { backgroundColor: u.color }]} /><Text style={[styles.pickerItemText, { color: theme.textColor }]}>{u.name}</Text></View>
                  </TouchableOpacity>
                ))}</ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
          <Modal visible={showParentPicker} transparent animationType="fade">
            <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowParentPicker(false)}>
              <View style={[styles.pickerSheet, { backgroundColor: theme.modalBg }]}><Text style={[styles.pickerTitle, { color: theme.textColor }]}>Выберите мероприятие</Text>
                <ScrollView style={{ maxHeight: 300 }}>
                  <TouchableOpacity style={[styles.pickerItem, !parentEventId && styles.pickerItemActive]} onPress={() => { setParentEventId(''); setShowParentPicker(false); }}><Text style={[styles.pickerItemText, { color: theme.textColor }]}>Без родительского</Text></TouchableOpacity>
                  {availableParents.map(e => (
                    <TouchableOpacity key={e.id} style={[styles.pickerItem, parentEventId === e.id && styles.pickerItemActive]} onPress={() => { setParentEventId(e.id); setShowParentPicker(false); }}>
                      <Text style={[styles.pickerItemText, { color: theme.textColor }]}>{e.title}</Text><Text style={[styles.pickerItemDate, { color: theme.subTextColor }]}>{formatDate(e.startDate)}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
          <Modal visible={showLocationPicker} transparent animationType="fade">
            <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowLocationPicker(false)}>
              <View style={[styles.pickerSheet, { backgroundColor: theme.modalBg }]}><Text style={[styles.pickerTitle, { color: theme.textColor }]}>Выберите место</Text>
                <ScrollView style={{ maxHeight: 400 }}>{LOCATIONS.map(loc => (
                  <TouchableOpacity key={loc} style={[styles.pickerItem, location === loc && styles.pickerItemActive]} onPress={() => { setLocation(loc); if (loc !== 'Другое') setCustomLocation(''); setShowLocationPicker(false); }}>
                    <Text style={[styles.pickerItemText, { color: theme.textColor }]}>{loc}</Text>
                  </TouchableOpacity>
                ))}</ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
          <Modal visible={showCopyCalendar} transparent animationType="slide">
            <View style={styles.overlay}>
              <View style={[styles.copyCalendarSheet, { backgroundColor: theme.modalBg }]}>
                <Text style={[styles.copyCalendarTitle, { color: theme.textColor }]}>Выберите даты для копирования</Text>
                <Calendar current={new Date().toISOString().split('T')[0]} minDate={'2026-01-01'} maxDate={`${new Date().getFullYear() + 2}-12-31`}
                  onDayPress={(day: any) => { const date = day.dateString; setCopyDates(prev => ({ ...prev, [date]: { selected: !prev[date]?.selected, selectedColor: '#27AE60' } })); }}
                  markedDates={copyDates} theme={{ ...theme.calTheme, todayTextColor: '#4A90D9', arrowColor: '#4A90D9' }} />
                <Text style={[styles.copyHint, { color: theme.textColor }]}>Выбрано дней: {Object.keys(copyDates).filter(d => copyDates[d].selected).length}</Text>
                <TouchableOpacity style={styles.saveButton} onPress={handleCopyToDates}><Text style={styles.saveButtonText}>📋 Создать копии</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => { setShowCopyCalendar(false); setCopyDates({}); }}><Text style={styles.cancelCopyText}>Отмена</Text></TouchableOpacity>
              </View>
            </View>
          </Modal>
          <DateTimePickerModal isVisible={isStartDatePickerVisible} mode="date" onConfirm={(date: Date) => { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0'); setStartDate(`${d}.${m}.${y}`); if (!endDate || unformatDate(endDate) < `${y}-${m}-${d}`) setEndDate(`${d}.${m}.${y}`); setStartDatePickerVisible(false); }} onCancel={() => setStartDatePickerVisible(false)} locale="ru" />
          <DateTimePickerModal isVisible={isEndDatePickerVisible} mode="date" onConfirm={(date: Date) => { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0'); setEndDate(`${d}.${m}.${y}`); setEndDatePickerVisible(false); }} onCancel={() => setEndDatePickerVisible(false)} locale="ru" />
          <DateTimePickerModal isVisible={isTimeFromPickerVisible} mode="time" onConfirm={(date: Date) => { setTimeFrom(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`); setTimeFromPickerVisible(false); }} onCancel={() => setTimeFromPickerVisible(false)} locale="ru" is24Hour />
          <DateTimePickerModal isVisible={isTimeToPickerVisible} mode="time" onConfirm={(date: Date) => { setTimeTo(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`); setTimeToPickerVisible(false); }} onCancel={() => setTimeToPickerVisible(false)} locale="ru" is24Hour />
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
  label: { fontSize: 14, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 14 },
  dateButton: { borderWidth: 1, borderRadius: 8, padding: 12, alignItems: 'center' },
  dateButtonText: { fontSize: 14 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 12, alignItems: 'center' },
  timeSeparator: { fontSize: 16 },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#F9F9F9', marginBottom: 4 },
  chipActive: { backgroundColor: '#4A90D9', borderColor: '#4A90D9' },
  chipText: { fontSize: 13, color: '#555' },
  chipTextActive: { color: 'white', fontWeight: '600' },
  saveButton: { backgroundColor: '#4A90D9', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  saveButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  copyButton: { backgroundColor: '#3498DB', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  copyButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  deleteButton: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4, borderWidth: 1, borderColor: '#E74C3C' },
  deleteButtonText: { color: '#E74C3C', fontSize: 16 },
  readOnlyRow: { paddingVertical: 12, borderBottomWidth: 1 },
  readOnlyLabel: { fontSize: 13, color: '#999', marginBottom: 4 },
  readOnlyValue: { fontSize: 15 },
  colorDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  pickerSheet: { borderRadius: 16, width: '85%', padding: 20, maxHeight: '70%' },
  pickerTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  pickerItem: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, marginBottom: 4 },
  pickerItemActive: { backgroundColor: '#EBF3FC' },
  pickerItemText: { fontSize: 15 },
  pickerItemDate: { fontSize: 12, marginTop: 2 },
  copyCalendarSheet: { borderRadius: 16, padding: 16, marginHorizontal: 20, maxHeight: '80%' },
  copyCalendarTitle: { fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 12 },
  copyHint: { textAlign: 'center', fontSize: 14, marginTop: 8 },
  cancelCopyText: { textAlign: 'center', color: '#E74C3C', fontSize: 16, marginTop: 12, padding: 8 },
});