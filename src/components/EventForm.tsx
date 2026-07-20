import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { Event } from '../services/eventsService';

interface EventFormProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: any) => void;
  onDelete?: (eventId: string) => void;
  onCopy?: (event: Event, dates: string[]) => void;
  initialDate?: string;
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

export default function EventForm({
  visible, onClose, onSave, onDelete, onCopy,
  initialDate, editEvent, existingEvents,
  currentUserId, isAdmin, allEvents,
}: EventFormProps) {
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

  const availableParents = (allEvents || []).filter(e =>
    e.unionId === effectiveUnionId && e.id !== editEvent?.id && !e.parentEventId
  );

  const selectedParent = availableParents.find(e => e.id === parentEventId);
  const selectedUnion = ALL_UNIONS.find(u => u.id === effectiveUnionId);

  useEffect(() => {
    if (editEvent) {
      setType(editEvent.type);
      setCustomDesc(editEvent.customDescription || '');
      setLevel(editEvent.level);
      setFormat(editEvent.format);
      if (editEvent.timeOfDay && editEvent.timeOfDay.includes('-')) {
        const [from, to] = editEvent.timeOfDay.split('-');
        setTimeFrom(from.trim()); setTimeTo(to.trim());
      } else { setTimeFrom(editEvent.timeOfDay || ''); setTimeTo(''); }
      const loc = editEvent.location || '';
      setLocation(LOCATIONS.includes(loc) ? loc : 'Другое');
      setCustomLocation(LOCATIONS.includes(loc) ? '' : loc);
      setParticipants(String(editEvent.expectedParticipants));
      setAudience(editEvent.audience);
      setStartDate(formatDate(editEvent.startDate));
      setEndDate(formatDate(editEvent.endDate));
      setParentEventId(editEvent.parentEventId || '');
      setSelectedUnionId(editEvent.unionId || '');
      setBudgetPlanned(editEvent.budgetPlanned != null ? String(editEvent.budgetPlanned) : '0');
      setBudgetSpent(editEvent.budgetSpent != null ? String(editEvent.budgetSpent) : '');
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
    if (isAdmin && !isEditing && !selectedUnionId) { Alert.alert('Ошибка', 'Выберите объединение'); return; }
    if (!type) { Alert.alert('Ошибка', 'Выберите тип'); return; }
    if (type === 'custom' && !customDesc.trim()) { Alert.alert('Ошибка', 'Опишите формат'); return; }
    if (!level) { Alert.alert('Ошибка', 'Выберите уровень'); return; }
    if (!format) { Alert.alert('Ошибка', 'Выберите формат'); return; }
    if (!timeFrom) { Alert.alert('Ошибка', 'Выберите время начала'); return; }
    if (!timeTo) { Alert.alert('Ошибка', 'Выберите время окончания'); return; }
    if (!location) { Alert.alert('Ошибка', 'Выберите место'); return; }
    if (location === 'Другое' && !customLocation.trim()) { Alert.alert('Ошибка', 'Укажите место'); return; }
    if (!participants || parseInt(participants) <= 0) { Alert.alert('Ошибка', 'Укажите количество участников'); return; }
    if (!audience) { Alert.alert('Ошибка', 'Выберите тип участников'); return; }
    if (checkConflict()) { Alert.alert('Конфликт', 'На эту дату, время и место уже запланировано мероприятие.'); return; }

    const finalUnionColor = parentEventId && selectedParent
      ? selectedParent.unionColor
      : (selectedUnion?.color || editEvent?.unionColor || '#000');

    onSave({
      id: editEvent?.id,
      unionId: effectiveUnionId,
      unionName: selectedUnion?.name || editEvent?.unionName || '',
      unionColor: finalUnionColor,
      type, customDescription: type === 'custom' ? customDesc : undefined,
      level, format,
      timeOfDay: `${timeFrom} - ${timeTo}`,
      location: actualLocation,
      expectedParticipants: parseInt(participants) || 0,
      audience,
      startDate: unformatDate(startDate),
      endDate: unformatDate(endDate),
      parentEventId: parentEventId || undefined,
      parentEventTitle: selectedParent?.title || undefined,
      budgetPlanned: parseFloat(budgetPlanned) || 0,
      budgetSpent: budgetSpent ? parseFloat(budgetSpent) : undefined,
    });
  };

  const handleCopyToDates = () => {
    const selectedDates = Object.keys(copyDates).filter(d => copyDates[d].selected);
    if (selectedDates.length === 0) {
      Alert.alert('Выберите даты', 'Выберите хотя бы одну дату для копирования');
      return;
    }
    if (editEvent && onCopy) {
      onCopy(editEvent, selectedDates);
      setShowCopyCalendar(false);
      setCopyDates({});
      onClose();
    }
  };

  const handleDelete = () => {
    Alert.alert('Удалить', 'Вы уверены?', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => { if (editEvent && onDelete) onDelete(editEvent.id); } },
    ]);
  };

  const handleStartDateConfirm = (date: Date) => {
    const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0');
    setStartDate(`${d}.${m}.${y}`);
    if (!endDate || unformatDate(endDate) < `${y}-${m}-${d}`) setEndDate(`${d}.${m}.${y}`);
    setStartDatePickerVisible(false);
  };
  const handleEndDateConfirm = (date: Date) => {
    const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0');
    setEndDate(`${d}.${m}.${y}`); setEndDatePickerVisible(false);
  };
  const handleTimeFromConfirm = (date: Date) => {
    setTimeFrom(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`);
    setTimeFromPickerVisible(false);
  };
  const handleTimeToConfirm = (date: Date) => {
    setTimeTo(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`);
    setTimeToPickerVisible(false);
  };

  if (isReadOnly && editEvent) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={styles.overlay}><View style={styles.container}>
          <View style={styles.header}><Text style={styles.headerTitle}>Просмотр</Text><TouchableOpacity onPress={onClose}><Text style={styles.closeButton}>✕</Text></TouchableOpacity></View>
          <ScrollView style={styles.form}>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Объединение:</Text><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[styles.colorDot, { backgroundColor: editEvent.unionColor }]} /><Text style={styles.readOnlyValue}>{editEvent.unionName}</Text></View></View>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Дата:</Text><Text style={styles.readOnlyValue}>{formatDate(editEvent.startDate)}{editEvent.endDate !== editEvent.startDate ? ` — ${formatDate(editEvent.endDate)}` : ''}</Text></View>
            {editEvent.parentEventTitle && <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>В рамках:</Text><Text style={[styles.readOnlyValue, { color: '#4A90D9' }]}>{editEvent.parentEventTitle}</Text></View>}
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Тип:</Text><Text style={styles.readOnlyValue}>{getTypeLabel(editEvent.type)}</Text></View>
            {editEvent.type === 'custom' && editEvent.customDescription && <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Описание:</Text><Text style={styles.readOnlyValue}>{editEvent.customDescription}</Text></View>}
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Уровень:</Text><Text style={styles.readOnlyValue}>{editEvent.level}</Text></View>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Формат:</Text><Text style={styles.readOnlyValue}>{editEvent.format}</Text></View>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Время:</Text><Text style={styles.readOnlyValue}>{editEvent.timeOfDay || '—'}</Text></View>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Место:</Text><Text style={styles.readOnlyValue}>{editEvent.location}</Text></View>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Участников:</Text><Text style={styles.readOnlyValue}>{editEvent.expectedParticipants}</Text></View>
            <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Тип участников:</Text><Text style={styles.readOnlyValue}>{AUDIENCES.find(a => a.key === editEvent.audience)?.label}</Text></View>
            {editEvent.budgetPlanned != null && <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Бюджет план:</Text><Text style={styles.readOnlyValue}>{editEvent.budgetPlanned} ₽</Text></View>}
            {editEvent.budgetSpent != null && <View style={styles.readOnlyRow}><Text style={styles.readOnlyLabel}>Бюджет факт:</Text><Text style={styles.readOnlyValue}>{editEvent.budgetSpent} ₽</Text></View>}
          </ScrollView>
        </View></View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}><View style={styles.container}>
        <View style={styles.header}><Text style={styles.headerTitle}>{isEditing ? 'Редактирование' : 'Новое мероприятие'}</Text><TouchableOpacity onPress={onClose}><Text style={styles.closeButton}>✕</Text></TouchableOpacity></View>
        <ScrollView style={styles.form}>
          {isAdmin && !isEditing && (
            <>
              <Text style={styles.label}>Объединение *</Text>
              <TouchableOpacity style={styles.dateButton} onPress={() => setShowUnionPicker(true)}>
                <Text style={[styles.dateButtonText, !selectedUnionId && { color: '#999' }]}>{selectedUnion ? selectedUnion.name : 'Выберите объединение'}</Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={styles.label}>Дата начала *</Text>
          <TouchableOpacity style={styles.dateButton} onPress={() => setStartDatePickerVisible(true)}><Text style={[styles.dateButtonText, !startDate && { color: '#999' }]}>{startDate || 'Выберите дату'}</Text></TouchableOpacity>
          <Text style={styles.label}>Дата окончания *</Text>
          <TouchableOpacity style={styles.dateButton} onPress={() => setEndDatePickerVisible(true)}><Text style={[styles.dateButtonText, !endDate && { color: '#999' }]}>{endDate || 'Выберите дату'}</Text></TouchableOpacity>

          <Text style={styles.label}>В рамках мероприятия</Text>
          <TouchableOpacity style={styles.dateButton} onPress={() => setShowParentPicker(true)}>
            <Text style={[styles.dateButtonText, !parentEventId && { color: '#999' }]}>{selectedParent ? selectedParent.title : 'Не выбрано'}</Text>
          </TouchableOpacity>
          {parentEventId && <TouchableOpacity style={{ marginTop: 4 }} onPress={() => setParentEventId('')}><Text style={{ color: '#E74C3C', fontSize: 12 }}>✕ Сбросить</Text></TouchableOpacity>}

          <Text style={styles.label}>Тип мероприятия *</Text>
          <View style={styles.chipContainer}>{EVENT_TYPES.map(t => (
            <TouchableOpacity key={t.key} style={[styles.chip, type === t.key && styles.chipActive]} onPress={() => setType(type === t.key ? '' : t.key)}>
              <Text style={[styles.chipText, type === t.key && styles.chipTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}</View>
          {type === 'custom' && <><Text style={styles.label}>Описание формата *</Text><TextInput style={styles.input} placeholder="Опишите формат" placeholderTextColor="#999" value={customDesc} onChangeText={setCustomDesc} /></>}

          <Text style={styles.label}>Уровень *</Text>
          <View style={styles.chipContainer}>{LEVELS.map(l => (
            <TouchableOpacity key={l} style={[styles.chip, level === l && styles.chipActive]} onPress={() => setLevel(level === l ? '' : l)}>
              <Text style={[styles.chipText, level === l && styles.chipTextActive]}>{l}</Text>
            </TouchableOpacity>
          ))}</View>

          <Text style={styles.label}>Формат *</Text>
          <View style={styles.chipContainer}>{FORMATS.map(f => (
            <TouchableOpacity key={f} style={[styles.chip, format === f && styles.chipActive]} onPress={() => setFormat(format === f ? '' : f)}>
              <Text style={[styles.chipText, format === f && styles.chipTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}</View>

          <Text style={styles.label}>Время *</Text>
          <View style={styles.timeRow}>
            <TouchableOpacity style={styles.timeButton} onPress={() => setTimeFromPickerVisible(true)}><Text style={[styles.dateButtonText, !timeFrom && { color: '#999' }]}>{timeFrom || 'с'}</Text></TouchableOpacity>
            <Text style={styles.timeSeparator}>—</Text>
            <TouchableOpacity style={styles.timeButton} onPress={() => setTimeToPickerVisible(true)}><Text style={[styles.dateButtonText, !timeTo && { color: '#999' }]}>{timeTo || 'по'}</Text></TouchableOpacity>
          </View>

          <Text style={styles.label}>Место *</Text>
          <TouchableOpacity style={styles.dateButton} onPress={() => setShowLocationPicker(true)}>
            <Text style={[styles.dateButtonText, !location && { color: '#999' }]}>{location === 'Другое' ? `Другое: ${customLocation || ''}` : location || 'Выберите место'}</Text>
          </TouchableOpacity>
          {location === 'Другое' && <TextInput style={[styles.input, { marginTop: 8 }]} placeholder="Введите место" placeholderTextColor="#999" value={customLocation} onChangeText={setCustomLocation} />}

          <Text style={styles.label}>Ожидаемое количество участников *</Text>
          <TextInput style={styles.input} placeholder="Число" placeholderTextColor="#999" keyboardType="numeric" value={participants} onChangeText={setParticipants} />

          {isAdmin && (
            <>
              <Text style={styles.label}>Бюджет плановый (₽)</Text>
              <TextInput style={styles.input} placeholder="0" placeholderTextColor="#999" keyboardType="numeric" value={budgetPlanned} onChangeText={setBudgetPlanned} />
              {isCompleted && (
                <>
                  <Text style={styles.label}>Бюджет фактический (₽)</Text>
                  <TextInput style={styles.input} placeholder="Сумма" placeholderTextColor="#999" keyboardType="numeric" value={budgetSpent} onChangeText={setBudgetSpent} />
                </>
              )}
            </>
          )}

          <Text style={styles.label}>Тип участников *</Text>
          <View style={styles.chipContainer}>{AUDIENCES.map(a => (
            <TouchableOpacity key={a.key} style={[styles.chip, audience === a.key && styles.chipActive]} onPress={() => setAudience(audience === a.key ? '' : a.key)}>
              <Text style={[styles.chipText, audience === a.key && styles.chipTextActive]} numberOfLines={2}>{a.label}</Text>
            </TouchableOpacity>
          ))}</View>

          <TouchableOpacity style={styles.saveButton} onPress={handleSave}><Text style={styles.saveButtonText}>{isEditing ? 'Сохранить' : 'Сохранить мероприятие'}</Text></TouchableOpacity>

          {canCopy && (
            <TouchableOpacity style={styles.copyButton} onPress={() => setShowCopyCalendar(true)}>
              <Text style={styles.copyButtonText}>📋 Копировать на другие дни</Text>
            </TouchableOpacity>
          )}

          {canDelete && (
            <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
              <Text style={styles.deleteButtonText}>🗑 Удалить</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <Modal visible={showUnionPicker} transparent animationType="fade">
          <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowUnionPicker(false)}>
            <View style={styles.pickerSheet}><Text style={styles.pickerTitle}>Выберите объединение</Text>
              <ScrollView style={{ maxHeight: 300 }}>{ALL_UNIONS.map(u => (
                <TouchableOpacity key={u.id} style={[styles.pickerItem, selectedUnionId === u.id && styles.pickerItemActive]} onPress={() => { setSelectedUnionId(u.id); setShowUnionPicker(false); }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={[styles.colorDot, { backgroundColor: u.color }]} /><Text style={styles.pickerItemText}>{u.name}</Text></View>
                </TouchableOpacity>
              ))}</ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        <Modal visible={showParentPicker} transparent animationType="fade">
          <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowParentPicker(false)}>
            <View style={styles.pickerSheet}><Text style={styles.pickerTitle}>Выберите мероприятие</Text>
              <ScrollView style={{ maxHeight: 300 }}>
                <TouchableOpacity style={[styles.pickerItem, !parentEventId && styles.pickerItemActive]} onPress={() => { setParentEventId(''); setShowParentPicker(false); }}><Text style={styles.pickerItemText}>Без родительского</Text></TouchableOpacity>
                {availableParents.map(e => (
                  <TouchableOpacity key={e.id} style={[styles.pickerItem, parentEventId === e.id && styles.pickerItemActive]} onPress={() => { setParentEventId(e.id); setShowParentPicker(false); }}>
                    <Text style={styles.pickerItemText}>{e.title}</Text><Text style={styles.pickerItemDate}>{formatDate(e.startDate)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        <Modal visible={showLocationPicker} transparent animationType="fade">
          <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setShowLocationPicker(false)}>
            <View style={styles.pickerSheet}><Text style={styles.pickerTitle}>Выберите место</Text>
              <ScrollView style={{ maxHeight: 400 }}>{LOCATIONS.map(loc => (
                <TouchableOpacity key={loc} style={[styles.pickerItem, location === loc && styles.pickerItemActive]} onPress={() => { setLocation(loc); if (loc !== 'Другое') setCustomLocation(''); setShowLocationPicker(false); }}>
                  <Text style={styles.pickerItemText}>{loc}</Text>
                </TouchableOpacity>
              ))}</ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        <Modal visible={showCopyCalendar} transparent animationType="slide">
          <View style={styles.overlay}>
            <View style={styles.copyCalendarSheet}>
              <Text style={styles.copyCalendarTitle}>Выберите даты для копирования</Text>
              <Calendar
                current={new Date().toISOString().split('T')[0]}
                minDate={'2026-01-01'}
                maxDate={`${new Date().getFullYear() + 2}-12-31`}
                onDayPress={(day: any) => {
                  const date = day.dateString;
                  setCopyDates(prev => ({
                    ...prev,
                    [date]: {
                      selected: !prev[date]?.selected,
                      selectedColor: '#27AE60',
                    },
                  }));
                }}
                markedDates={copyDates}
                theme={{ todayTextColor: '#4A90D9', arrowColor: '#4A90D9' }}
              />
              <Text style={styles.copyHint}>
                Выбрано дней: {Object.keys(copyDates).filter(d => copyDates[d].selected).length}
              </Text>
              <TouchableOpacity style={styles.saveButton} onPress={handleCopyToDates}>
                <Text style={styles.saveButtonText}>📋 Создать копии</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setShowCopyCalendar(false); setCopyDates({}); }}>
                <Text style={styles.cancelCopyText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <DateTimePickerModal isVisible={isStartDatePickerVisible} mode="date" onConfirm={handleStartDateConfirm} onCancel={() => setStartDatePickerVisible(false)} locale="ru" />
        <DateTimePickerModal isVisible={isEndDatePickerVisible} mode="date" onConfirm={handleEndDateConfirm} onCancel={() => setEndDatePickerVisible(false)} locale="ru" />
        <DateTimePickerModal isVisible={isTimeFromPickerVisible} mode="time" onConfirm={handleTimeFromConfirm} onCancel={() => setTimeFromPickerVisible(false)} locale="ru" is24Hour />
        <DateTimePickerModal isVisible={isTimeToPickerVisible} mode="time" onConfirm={handleTimeToConfirm} onCancel={() => setTimeToPickerVisible(false)} locale="ru" is24Hour />
      </View></View>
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
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginTop: 16, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 10, fontSize: 14, color: '#333' },
  dateButton: { borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 12, backgroundColor: '#F9F9F9', alignItems: 'center' },
  dateButtonText: { fontSize: 14, color: '#333' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeButton: { flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 12, backgroundColor: '#F9F9F9', alignItems: 'center' },
  timeSeparator: { fontSize: 16, color: '#555' },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#F9F9F9', marginBottom: 4 },
  chipActive: { backgroundColor: '#4A90D9', borderColor: '#4A90D9' },
  chipText: { fontSize: 13, color: '#555' },
  chipTextActive: { color: 'white', fontWeight: '600' },
  saveButton: { backgroundColor: '#4A90D9', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  saveButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  copyButton: { backgroundColor: '#3498DB', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  copyButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  deleteButton: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12, marginBottom: 20, borderWidth: 1, borderColor: '#E74C3C' },
  deleteButtonText: { color: '#E74C3C', fontSize: 16 },
  readOnlyRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  readOnlyLabel: { fontSize: 13, color: '#999', marginBottom: 4 },
  readOnlyValue: { fontSize: 15, color: '#2C3E50' },
  colorDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  pickerSheet: { backgroundColor: 'white', borderRadius: 16, width: '85%', padding: 20, maxHeight: '70%' },
  pickerTitle: { fontSize: 18, fontWeight: 'bold', color: '#2C3E50', marginBottom: 16, textAlign: 'center' },
  pickerItem: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, marginBottom: 4 },
  pickerItemActive: { backgroundColor: '#EBF3FC' },
  pickerItemText: { fontSize: 15, color: '#333' },
  pickerItemDate: { fontSize: 12, color: '#7F8C8D', marginTop: 2 },
  copyCalendarSheet: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginHorizontal: 20, maxHeight: '80%' },
  copyCalendarTitle: { fontSize: 16, fontWeight: 'bold', color: '#2C3E50', textAlign: 'center', marginBottom: 12 },
  copyHint: { textAlign: 'center', fontSize: 14, color: '#555', marginTop: 8 },
  cancelCopyText: { textAlign: 'center', color: '#E74C3C', fontSize: 16, marginTop: 12, padding: 8 },
});