import { EncodingType, cacheDirectory, writeAsStringAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import * as XLSX from 'xlsx';
import { useTheme } from '../../hooks/useTheme';
import { Event } from '../../services/eventsService';
import { eventsStore } from '../../services/eventsStore';

type Period = 'day' | 'week' | 'month' | 'year' | 'all' | 'custom';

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

function getDateRange(period: Period, customStart?: string, customEnd?: string): { start: string; end: string } {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  switch (period) {
    case 'day': return { start: today, end: today };
    case 'week': {
      const dow = now.getDay() || 7; const mon = new Date(now); mon.setDate(now.getDate() - dow + 1);
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      return { start: mon.toISOString().split('T')[0], end: sun.toISOString().split('T')[0] };
    }
    case 'month': { const s = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`; const e = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-31`; return { start: s, end: e }; }
    case 'year': return { start: `${now.getFullYear()}-01-01`, end: `${now.getFullYear()}-12-31` };
    case 'all': return { start: '2020-01-01', end: '2099-12-31' };
    case 'custom': return { start: customStart || today, end: customEnd || today };
  }
}

const PERIOD_OPTIONS: { key: Period; label: string; icon: string }[] = [
  { key: 'day', label: 'День', icon: '📅' }, { key: 'week', label: 'Неделя', icon: '📆' },
  { key: 'month', label: 'Месяц', icon: '🗓' }, { key: 'year', label: 'Год', icon: '📈' },
  { key: 'all', label: 'Всё время', icon: '🕰' }, { key: 'custom', label: 'Произвольный период', icon: '✏️' },
];

const EVENT_TYPE_LABELS: Record<string, string> = {
  rehearsal: 'Репетиция', lesson: 'Занятие', meeting: 'Встреча', concert: 'Концерт', contest: 'Конкурс', custom: 'Свой формат',
};
const STATUS_LABELS: Record<string, string> = {
  planned: 'Запланировано', completed: 'Завершено', cancelled: 'Неподтв.', confirmed: 'Подтв.',
};

function getStatusBadge(status: string) {
  switch (status) { case 'confirmed': return { text: '✓ Подтв.', color: '#27AE60' }; case 'cancelled': return { text: 'Неподтв.', color: '#E74C3C' }; default: return { text: 'Ожидает', color: '#F39C12' }; }
}

function SummaryBlock({ title, total, confirmed, cancelled, pending, participants, budgetPlanned, budgetSpent, dateRange, onPeriodPress, periodDisplayName, theme }: any) {
  return (
    <View style={[styles.summaryCard, { backgroundColor: theme.cardBg }]}>
      <View style={styles.summaryHeader}>
        <Text style={[styles.summaryTitle, { color: theme.textColor }]}>{title}</Text>
        <TouchableOpacity onPress={onPeriodPress} style={styles.gearButton}><Text style={styles.settingsIcon}>⚙️</Text></TouchableOpacity>
      </View>
      <View style={styles.periodBadge}><Text style={styles.periodBadgeText}>{periodDisplayName}</Text></View>
      {periodDisplayName !== 'Всё время' && <Text style={[styles.dateRange, { color: theme.subTextColor }]}>{dateRange}</Text>}
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}><Text style={[styles.summaryValue, { color: theme.textColor }]}>{total}</Text><Text style={styles.summaryLabel}>Всего</Text></View>
        <View style={styles.summaryItem}><Text style={[styles.summaryValue, { color: '#27AE60' }]}>{confirmed}</Text><Text style={styles.summaryLabel}>Подтв.</Text></View>
        <View style={styles.summaryItem}><Text style={[styles.summaryValue, { color: '#E74C3C' }]}>{cancelled}</Text><Text style={styles.summaryLabel}>Неподтв.</Text></View>
        <View style={styles.summaryItem}><Text style={[styles.summaryValue, { color: '#F39C12' }]}>{pending}</Text><Text style={styles.summaryLabel}>Ожидают</Text></View>
      </View>
      <View style={[styles.totalRow, { borderTopColor: theme.borderColor }]}><Text style={[styles.totalText, { color: theme.textColor }]}>👥 Участников: <Text style={{ fontWeight: 'bold' }}>{participants}</Text></Text></View>
      <View style={[styles.totalRow, { borderTopColor: theme.borderColor }]}><Text style={[styles.totalText, { color: theme.textColor }]}>💰 Бюджет план: <Text style={{ fontWeight: 'bold' }}>{budgetPlanned} ₽</Text></Text></View>
      <View style={[styles.totalRow, { borderTopColor: theme.borderColor }]}><Text style={[styles.totalText, { color: theme.textColor }]}>💸 Бюджет факт: <Text style={{ fontWeight: 'bold' }}>{budgetSpent} ₽</Text></Text></View>
    </View>
  );
}

function PeriodCalendar({ visible, onClose, selectingStart, customStart, customEnd, start, end, onSelectDate, theme }: any) {
  const maxYear = new Date().getFullYear() + 2;
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.calendarOverlay}>
        <View style={[styles.calendarSheet, { backgroundColor: theme.modalBg }]}>
          <Text style={[styles.calendarTitle, { color: theme.textColor }]}>{selectingStart ? 'Выберите начальную дату' : 'Выберите конечную дату'}</Text>
          <Calendar current={selectingStart ? (customStart || start) : (customEnd || end)} minDate={'2020-01-01'} maxDate={`${maxYear}-12-31`}
            onDayPress={(day: any) => onSelectDate(day.dateString)}
            markedDates={{ [customStart]: { selected: true, selectedColor: '#4A90D9' }, [customEnd]: { selected: true, selectedColor: '#E74C3C' } }}
            theme={theme.calTheme} />
          <TouchableOpacity style={styles.calendarClose} onPress={onClose}><Text style={styles.calendarCloseText}>Закрыть</Text></TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function AdminScreen() {
  const theme = useTheme();
  const [events, setEvents] = useState<Event[]>([]);
  const [period, setPeriod] = useState<Period>('all');
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectingStart, setSelectingStart] = useState(true);
  const [unionPeriod, setUnionPeriod] = useState<Period>('all');
  const [showUnionPeriodMenu, setShowUnionPeriodMenu] = useState(false);
  const [showUnionCalendar, setShowUnionCalendar] = useState(false);
  const [unionCustomStart, setUnionCustomStart] = useState('');
  const [unionCustomEnd, setUnionCustomEnd] = useState('');
  const [unionSelectingStart, setUnionSelectingStart] = useState(true);
  const [selectedUnion, setSelectedUnion] = useState<typeof ALL_UNIONS[0] | null>(null);
  const [showUnionDetail, setShowUnionDetail] = useState(false);

  useEffect(() => { eventsStore.load().then(setEvents); return eventsStore.subscribe(setEvents); }, []);

  const { start, end } = getDateRange(period, customStart, customEnd);
  const { start: uStart, end: uEnd } = getDateRange(unionPeriod, unionCustomStart, unionCustomEnd);

  const filteredEvents = useMemo(() => events.filter(e => e.startDate >= start && e.startDate <= end), [events, start, end]);
  const unionFilteredEvents = useMemo(() => events.filter(e => e.startDate >= uStart && e.startDate <= uEnd), [events, uStart, uEnd]);

  const calcStats = (evs: Event[]) => ({
    total: evs.length, confirmed: evs.filter(e => e.status === 'confirmed').length,
    cancelled: evs.filter(e => e.status === 'cancelled').length,
    pending: evs.filter(e => e.status !== 'confirmed' && e.status !== 'cancelled').length,
    participants: evs.filter(e => e.status === 'confirmed').reduce((s, e) => s + (e.actualParticipants || e.expectedParticipants), 0),
    budgetPlanned: evs.reduce((s, e) => s + (e.budgetPlanned || 0), 0),
    budgetSpent: evs.reduce((s, e) => s + (e.budgetSpent || 0), 0),
  });

  const totalStats = useMemo(() => calcStats(filteredEvents), [filteredEvents]);
  const unionsStats = useMemo(() => ALL_UNIONS.map(union => ({ ...union, ...calcStats(filteredEvents.filter(e => e.unionId === union.id)) })), [filteredEvents]);

  const getPeriodName = (p: Period, cs: string, ce: string) => p === 'custom' && cs ? `${formatDate(cs)} – ${formatDate(ce)}` : PERIOD_OPTIONS.find(o => o.key === p)?.label || 'Месяц';
  const pdName = getPeriodName(period, customStart, customEnd);
  const updName = getPeriodName(unionPeriod, unionCustomStart, unionCustomEnd);

  const openUnionDetail = (union: typeof ALL_UNIONS[0]) => { setSelectedUnion(union); setUnionPeriod('all'); setUnionCustomStart(''); setUnionCustomEnd(''); setShowUnionDetail(true); };
  const unionDetail = useMemo(() => {
    if (!selectedUnion) return null;
    const ue = unionFilteredEvents.filter(e => e.unionId === selectedUnion.id);
    return { events: ue, ...calcStats(ue) };
  }, [selectedUnion, unionFilteredEvents]);

  const exportToExcel = async () => {
    if (filteredEvents.length === 0) { Alert.alert('Нет данных', 'Нет мероприятий для экспорта'); return; }
    const headers = ['Название', 'Объединение', 'Тип', 'Дата начала', 'Дата окончания', 'Время', 'Место', 'Уровень', 'Формат', 'Участников ожидалось', 'Участников фактически', 'Статус', 'Бюджет план', 'Бюджет факт', 'В рамках', 'Подтверждено'];
    const rows = filteredEvents.map(e => [e.title, e.unionName, EVENT_TYPE_LABELS[e.type] || e.type, formatDate(e.startDate), formatDate(e.endDate), e.timeOfDay, e.location, e.level, e.format, e.expectedParticipants, e.actualParticipants ?? '', STATUS_LABELS[e.status] || e.status, e.budgetPlanned ?? 0, e.budgetSpent ?? '', e.parentEventTitle ?? '', e.confirmedAt ? new Date(e.confirmedAt).toLocaleString('ru-RU') : ''].map(v => String(v ?? '').includes(',') ? `"${v}"` : v).join(','));
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const filePath = cacheDirectory + `Analitika_${start}_${end}.xlsx`;
    const wb = XLSX.utils.book_new(); const ws = XLSX.utils.aoa_to_sheet([headers, ...rows.map(r => r.split(','))]);
    ws['!cols'] = headers.map(() => ({ wch: 20 })); XLSX.utils.book_append_sheet(wb, ws, 'Аналитика');
    const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
    await writeAsStringAsync(filePath, wbout, { encoding: EncodingType.Base64 });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) await Sharing.shareAsync(filePath, { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', dialogTitle: 'Экспорт аналитики' });
    else Alert.alert('Недоступно', 'Шаринг не поддерживается');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bgColor }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SummaryBlock title="📊 Общая сводка" {...totalStats} dateRange={`${formatDate(start)} – ${formatDate(end)}`} onPeriodPress={() => setShowPeriodMenu(true)} periodDisplayName={pdName} theme={theme} />
        <TouchableOpacity style={styles.exportButton} onPress={exportToExcel}><Text style={styles.exportButtonText}>📥 Экспорт в Excel</Text></TouchableOpacity>
        <Text style={[styles.sectionTitle, { color: theme.textColor }]}>По объединениям</Text>
        {unionsStats.map(u => (
          <TouchableOpacity key={u.id} style={[styles.unionCard, { backgroundColor: theme.cardBg }]} activeOpacity={0.7} onPress={() => openUnionDetail(u)}>
            <View style={styles.unionHeader}><View style={[styles.unionDot, { backgroundColor: u.color }]} /><Text style={[styles.unionName, { color: theme.textColor }]}>{u.name}</Text><Text style={styles.unionArrow}>→</Text></View>
            <View style={styles.unionStats}>
              <View style={styles.unionStatItem}><View style={[styles.statBadge, { backgroundColor: '#27AE60' }]} /><Text style={[styles.unionStatText, { color: theme.subTextColor }]}>Подтв: {u.confirmed}</Text></View>
              <View style={styles.unionStatItem}><View style={[styles.statBadge, { backgroundColor: '#E74C3C' }]} /><Text style={[styles.unionStatText, { color: theme.subTextColor }]}>Неподтв: {u.cancelled}</Text></View>
              <View style={styles.unionStatItem}><View style={[styles.statBadge, { backgroundColor: '#F39C12' }]} /><Text style={[styles.unionStatText, { color: theme.subTextColor }]}>Ожид: {u.pending}</Text></View>
            </View>
            <Text style={[styles.unionParticipants, { color: theme.subTextColor, borderTopColor: theme.borderColor }]}>👥 Участников: {u.participants} | Всего мер.: {u.total}</Text>
            <Text style={[styles.unionParticipants, { color: theme.subTextColor, borderTopColor: theme.borderColor }]}>💰 План: {u.budgetPlanned} ₽ | 💸 Факт: {u.budgetSpent} ₽</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={showPeriodMenu} transparent animationType="fade">
        <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setShowPeriodMenu(false)}>
          <View style={[styles.menuSheet, { backgroundColor: theme.modalBg }]}>
            <Text style={[styles.menuTitle, { color: theme.textColor }]}>Выберите период</Text>
            {PERIOD_OPTIONS.map(o => (
              <TouchableOpacity key={o.key} style={[styles.menuItem, period === o.key && styles.menuItemActive]}
                onPress={() => { setPeriod(o.key); setShowPeriodMenu(false); if (o.key === 'custom') { setSelectingStart(true); setShowCalendar(true); } }}>
                <Text style={styles.menuItemIcon}>{o.icon}</Text><Text style={[styles.menuItemText, { color: theme.textColor }, period === o.key && styles.menuItemTextActive]}>{o.label}</Text>
                {period === o.key && <Text style={styles.menuCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
      <PeriodCalendar visible={showCalendar} onClose={() => setShowCalendar(false)} selectingStart={selectingStart} customStart={customStart} customEnd={customEnd} start={start} end={end} theme={theme}
        onSelectDate={(d: string) => { if (selectingStart) { setCustomStart(d); setSelectingStart(false); } else { setCustomEnd(d); setSelectingStart(true); setShowCalendar(false); setPeriod('custom'); } }} />

      <Modal visible={showUnionDetail} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={[styles.eventsSheet, { backgroundColor: theme.modalBg }]}>
            <View style={[styles.eventsHeader, { borderBottomColor: theme.borderColor }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}><View style={[styles.unionDot, { backgroundColor: selectedUnion?.color }]} /><Text style={[styles.eventsTitle, { color: theme.textColor }]}>{selectedUnion?.name}</Text></View>
              <TouchableOpacity onPress={() => setShowUnionDetail(false)}><Text style={styles.closeButton}>✕</Text></TouchableOpacity>
            </View>
            {unionDetail && (
              <>
                <SummaryBlock title="Сводка объединения" {...unionDetail} dateRange={`${formatDate(uStart)} – ${formatDate(uEnd)}`} onPeriodPress={() => setShowUnionPeriodMenu(true)} periodDisplayName={updName} theme={theme} />
                <Text style={[styles.eventsListTitle, { color: theme.textColor }]}>Мероприятия:</Text>
                <FlatList data={unionDetail.events} keyExtractor={item => item.id} style={{ maxHeight: 250 }}
                  renderItem={({ item }) => {
                    const b = getStatusBadge(item.status);
                    return (
                      <View style={[styles.eventItem, { borderLeftColor: b.color, backgroundColor: theme.isDark ? '#1A1A2E' : '#FAFAFA' }]}>
                        <View style={styles.eventItemHeader}><Text style={[styles.eventItemTitle, { color: theme.textColor }]}>{item.title}</Text><View style={[styles.eventBadge, { backgroundColor: b.color }]}><Text style={styles.eventBadgeText}>{b.text}</Text></View></View>
                        {item.parentEventTitle && <Text style={styles.eventParent}>В рамках: {item.parentEventTitle}</Text>}
                        <Text style={[styles.eventItemDate, { color: theme.subTextColor }]}>{formatDate(item.startDate)} | {item.timeOfDay}</Text>
                        <Text style={[styles.eventItemLocation, { color: theme.subTextColor }]}>📍 {item.location}</Text>
                        <Text style={[styles.eventItemParticipants, { color: theme.subTextColor }]}>👥 {item.status === 'confirmed' ? `Факт: ${item.actualParticipants || item.expectedParticipants} чел.` : `Ожидалось: ${item.expectedParticipants} чел.`}</Text>
                        <Text style={[styles.eventItemParticipants, { color: theme.subTextColor }]}>💰 План: {item.budgetPlanned || 0} ₽ | 💸 Факт: {item.budgetSpent || 0} ₽</Text>
                      </View>
                    );
                  }}
                  ListEmptyComponent={<Text style={styles.emptyText}>Нет мероприятий</Text>} />
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showUnionPeriodMenu} transparent animationType="fade">
        <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setShowUnionPeriodMenu(false)}>
          <View style={[styles.menuSheet, { backgroundColor: theme.modalBg }]}>
            <Text style={[styles.menuTitle, { color: theme.textColor }]}>Выберите период</Text>
            {PERIOD_OPTIONS.map(o => (
              <TouchableOpacity key={o.key} style={[styles.menuItem, unionPeriod === o.key && styles.menuItemActive]}
                onPress={() => { setUnionPeriod(o.key); setShowUnionPeriodMenu(false); if (o.key === 'custom') { setUnionSelectingStart(true); setShowUnionCalendar(true); } }}>
                <Text style={styles.menuItemIcon}>{o.icon}</Text><Text style={[styles.menuItemText, { color: theme.textColor }, unionPeriod === o.key && styles.menuItemTextActive]}>{o.label}</Text>
                {unionPeriod === o.key && <Text style={styles.menuCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
      <PeriodCalendar visible={showUnionCalendar} onClose={() => setShowUnionCalendar(false)} selectingStart={unionSelectingStart} customStart={unionCustomStart} customEnd={unionCustomEnd} start={uStart} end={uEnd} theme={theme}
        onSelectDate={(d: string) => { if (unionSelectingStart) { setUnionCustomStart(d); setUnionSelectingStart(false); } else { setUnionCustomEnd(d); setUnionSelectingStart(true); setShowUnionCalendar(false); setUnionPeriod('custom'); } }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summaryCard: { borderRadius: 16, padding: 16, marginBottom: 16, elevation: 2 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  summaryTitle: { fontSize: 16, fontWeight: 'bold' },
  gearButton: { padding: 4 },
  settingsIcon: { fontSize: 20, color: '#4A90D9' },
  periodBadge: { alignSelf: 'flex-start', backgroundColor: '#EBF3FC', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, marginBottom: 6 },
  periodBadgeText: { fontSize: 12, color: '#4A90D9', fontWeight: '600' },
  dateRange: { fontSize: 12, marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  summaryItem: { alignItems: 'center' },
  summaryValue: { fontSize: 24, fontWeight: 'bold' },
  summaryLabel: { fontSize: 11, color: '#7F8C8D', marginTop: 2 },
  totalRow: { borderTopWidth: 1, paddingTop: 8, alignItems: 'center', marginTop: 4 },
  totalText: { fontSize: 14 },
  exportButton: { backgroundColor: '#27AE60', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20 },
  exportButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  unionCard: { borderRadius: 12, padding: 14, marginBottom: 10, elevation: 1 },
  unionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  unionDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  unionName: { flex: 1, fontSize: 14, fontWeight: '600' },
  unionArrow: { fontSize: 16, color: '#BDC3C7' },
  unionStats: { flexDirection: 'row', gap: 14, marginBottom: 6 },
  unionStatItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statBadge: { width: 8, height: 8, borderRadius: 4 },
  unionStatText: { fontSize: 12 },
  unionParticipants: { fontSize: 12, paddingTop: 6, borderTopWidth: 1 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20, fontSize: 14 },
  menuOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  menuSheet: { borderRadius: 16, width: '85%', padding: 20 },
  menuTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, marginBottom: 4 },
  menuItemActive: { backgroundColor: '#EBF3FC' },
  menuItemIcon: { fontSize: 20, marginRight: 12 },
  menuItemText: { fontSize: 16, flex: 1 },
  menuItemTextActive: { color: '#4A90D9', fontWeight: '600' },
  menuCheck: { fontSize: 18, color: '#4A90D9', fontWeight: 'bold' },
  calendarOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  calendarSheet: { borderRadius: 16, padding: 16 },
  calendarTitle: { fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 12 },
  calendarClose: { marginTop: 12, padding: 12, alignItems: 'center' },
  calendarCloseText: { color: '#4A90D9', fontSize: 16 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  eventsSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%', paddingBottom: 20 },
  eventsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  eventsTitle: { fontSize: 17, fontWeight: 'bold', flex: 1 },
  closeButton: { fontSize: 22, color: '#999', padding: 4 },
  eventsListTitle: { fontSize: 15, fontWeight: 'bold', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  eventItem: { borderLeftWidth: 3, paddingLeft: 12, paddingVertical: 10, marginHorizontal: 16, marginTop: 8, borderRadius: 8 },
  eventItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  eventItemTitle: { fontSize: 14, fontWeight: '600', flex: 1 },
  eventBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  eventBadgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
  eventParent: { fontSize: 11, color: '#4A90D9', marginTop: 1, marginBottom: 2 },
  eventItemDate: { fontSize: 12 },
  eventItemLocation: { fontSize: 12, marginTop: 2 },
  eventItemParticipants: { fontSize: 12, marginTop: 2 },
});