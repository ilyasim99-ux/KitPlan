import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import EventForm from '../../components/EventForm';
import { useAuth } from '../../contexts/AuthContext';
import { Event, getMarkedDates } from '../../services/eventsService';
import { eventsStore } from '../../services/eventsStore';

LocaleConfig.locales['ru'] = {
  monthNames: ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
  monthNamesShort: ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'],
  dayNames: ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'],
  dayNamesShort: ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],
  today: 'Сегодня',
};
LocaleConfig.defaultLocale = 'ru';

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

export default function PlanningScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isDark = useColorScheme() === 'dark';
  const bgColor = isDark ? '#1A1A2E' : '#F5F6FA';
  const cardBg = isDark ? '#16213E' : '#FFFFFF';
  const textColor = isDark ? '#E0E0E0' : '#2C3E50';
  const subTextColor = isDark ? '#A0A0A0' : '#7F8C8D';
  const borderColor = isDark ? '#333' : '#EEE';
  const calTheme = isDark ? {
    backgroundColor: '#1A1A2E', calendarBackground: '#16213E',
    textSectionTitleColor: '#A0A0A0', dayTextColor: '#E0E0E0',
    todayTextColor: '#4A90D9', selectedDayTextColor: '#FFF',
    monthTextColor: '#E0E0E0', arrowColor: '#4A90D9', textDisabledColor: '#555',
  } : {
    todayTextColor: '#4A90D9', selectedDayBackgroundColor: '#4A90D9',
    arrowColor: '#4A90D9', selectedDayTextColor: '#FFF',
  };

  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [showAll, setShowAll] = useState(isAdmin);
  const [showOwn, setShowOwn] = useState(!isAdmin);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<Event[]>([]);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showDayEvents, setShowDayEvents] = useState(true);
  const [showUpcoming, setShowUpcoming] = useState(true);

  const params = useLocalSearchParams();
  const router = useRouter();

  useEffect(() => {
    eventsStore.load().then(setEvents);
    return eventsStore.subscribe(setEvents);
  }, []);

  useEffect(() => {
    if (params.openAdd === 'true') {
      setEditingEvent(null);
      setShowForm(true);
      router.replace('/(tabs)/planning');
    }
  }, [params.openAdd]);

  const filteredEvents = useMemo(() => {
    let result = events;
    if (!isAdmin && !showAll) result = result.filter(e => e.unionId === user?.id);
    return result;
  }, [events, showAll, user, isAdmin]);

  const markedDates = useMemo(() => getMarkedDates(filteredEvents), [filteredEvents]);

  const sortByDateTime = (a: Event, b: Event) => {
    const dateCompare = a.startDate.localeCompare(b.startDate);
    if (dateCompare !== 0) return dateCompare;
    return (a.timeOfDay || '').localeCompare(b.timeOfDay || '');
  };

  const upcomingEvents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return filteredEvents
      .filter(e => e.status !== 'cancelled' && e.startDate >= today)
      .sort(sortByDateTime)
      .slice(0, 10);
  }, [filteredEvents]);

  const handleDayPress = (day: any) => {
    setSelectedDate(day.dateString);
    const dayEvents = filteredEvents.filter(e => 
      e.startDate <= day.dateString && e.endDate >= day.dateString
    ).sort(sortByDateTime);
    setSelectedEvents(dayEvents);
    setShowDayEvents(true);
  };

  const handleEditEvent = (event: Event) => { setEditingEvent(event); setShowForm(true); };

  const handleSaveEvent = (eventData: any) => {
    if (!eventData) {
      console.error('handleSaveEvent: eventData is null or undefined');
      return;
    }

    const MAX_PER_DAY = 2;
    const unionId = eventData.unionId || user?.id;
    
    console.log('🟣 handleSaveEvent user?.color:', user?.color);
    console.log('🟣 handleSaveEvent eventData.unionColor:', eventData.unionColor);
    
    const sameDayCount = events.filter(e => 
      e.startDate === eventData.startDate && 
      e.unionId === unionId && 
      e.id !== eventData.id
    ).length;
    
    if (!eventData.id && sameDayCount >= MAX_PER_DAY) {
      Alert.alert('Ограничение', `Нельзя создать более ${MAX_PER_DAY} мероприятий от одного объединения на одну дату.`);
      return;
    }

    const typeLabels: Record<string, string> = {
      rehearsal: 'Репетиция', lesson: 'Занятие', meeting: 'Встреча',
      concert: 'Концерт', contest: 'Конкурс', custom: eventData.customDescription || 'Свой формат',
    };
    
    if (eventData.id) {
      // Редактирование
      const parentEvent = eventData.parentEventId ? events.find(e => e.id === eventData.parentEventId) : null;
      eventsStore.update(eventData.id, {
        title: typeLabels[eventData.type] || eventData.type, type: eventData.type,
        customDescription: eventData.customDescription, startDate: eventData.startDate,
        endDate: eventData.endDate, level: eventData.level, format: eventData.format,
        timeOfDay: eventData.timeOfDay, location: eventData.location,
        expectedParticipants: eventData.expectedParticipants, audience: eventData.audience,
        parentEventId: eventData.parentEventId, parentEventTitle: eventData.parentEventTitle,
        unionColor: parentEvent ? parentEvent.unionColor : eventData.unionColor,
        budgetPlanned: eventData.budgetPlanned, budgetSpent: eventData.budgetSpent,
      });
    } else {
      // Создание нового
      const parentEvent = eventData.parentEventId ? events.find(e => e.id === eventData.parentEventId) : null;
      const newEventColor = parentEvent 
        ? parentEvent.unionColor 
        : (eventData.unionColor && eventData.unionColor !== '#000' 
            ? eventData.unionColor 
            : (user?.color || '#E74C3C'));
      
      console.log('🟣 newEventColor:', newEventColor);
      
      eventsStore.add({
        id: Date.now().toString(),
        unionId: unionId || '',
        unionName: eventData.unionName || user?.name || '',
        unionColor: newEventColor,
        title: typeLabels[eventData.type] || eventData.type, type: eventData.type,
        customDescription: eventData.customDescription, startDate: eventData.startDate,
        endDate: eventData.endDate, level: eventData.level, format: eventData.format,
        timeOfDay: eventData.timeOfDay, location: eventData.location,
        expectedParticipants: eventData.expectedParticipants, audience: eventData.audience,
        status: 'planned', parentEventId: eventData.parentEventId,
        parentEventTitle: eventData.parentEventTitle,
        budgetPlanned: eventData.budgetPlanned, budgetSpent: eventData.budgetSpent,
      });
    }
    setShowForm(false); setEditingEvent(null);
  };

  const handleCopyEvent = (event: Event, dates: string[]) => {
    if (dates.length > 10) {
      Alert.alert('Слишком много дат', 'Можно скопировать не более 10 дат за раз');
      return;
    }
    dates.forEach(date => {
      eventsStore.add({
        ...event,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        startDate: date, endDate: date,
        status: 'planned', actualParticipants: undefined,
        confirmedAt: undefined, budgetSpent: undefined,
      });
    });
    setShowForm(false); setEditingEvent(null);
  };

  const handleDeleteEvent = (eventId: string) => {
    eventsStore.remove(eventId);
    setShowForm(false); setEditingEvent(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {isAdmin ? (
        <View style={styles.adminBanner}><Text style={styles.adminBannerText}>👑 Режим администратора — видны все мероприятия</Text></View>
      ) : (
        <View style={[styles.filters, { backgroundColor: cardBg, borderBottomColor: borderColor }]}>
          <View style={styles.filterRow}><Text style={[styles.filterText, { color: subTextColor }]}>Мои мероприятия</Text><Switch value={showOwn} onValueChange={(v) => { setShowOwn(v); if (v) setShowAll(false); }} trackColor={{ false: '#DDD', true: '#4A90D9' }} /></View>
          <View style={styles.filterRow}><Text style={[styles.filterText, { color: subTextColor }]}>Все мероприятия КиТа</Text><Switch value={showAll} onValueChange={(v) => { setShowAll(v); if (v) setShowOwn(true); }} trackColor={{ false: '#DDD', true: '#4A90D9' }} /></View>
        </View>
      )}

      <Calendar
        key={isDark ? 'dark' : 'light'}
        current={new Date().toISOString().split('T')[0]}
        minDate={'2020-01-01'}
        maxDate={`${new Date().getFullYear() + 2}-12-31`}
        onDayPress={handleDayPress}
        markedDates={{ ...markedDates, [selectedDate]: { ...(markedDates[selectedDate] || {}), selected: true, selectedColor: '#4A90D9' } }}
        markingType="multi-dot"
        theme={calTheme}
        enableSwipeMonths
        firstDay={1}
      />

      {selectedEvents.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
          <TouchableOpacity style={styles.sectionHeader} onPress={() => setShowDayEvents(!showDayEvents)}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>📅 Мероприятия {formatDate(selectedDate)}</Text>
            <Text style={{ color: subTextColor }}>{showDayEvents ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {showDayEvents && (
            <ScrollView style={styles.dayEventsScroll} nestedScrollEnabled>
              {selectedEvents.map(event => (
                <TouchableOpacity key={event.id} style={[styles.compactCard, { borderLeftColor: event.unionColor, backgroundColor: isDark ? '#1A1A2E' : '#FAFAFA' }]} onPress={() => handleEditEvent(event)}>
                  <View style={styles.cardHeader}><Text style={[styles.cardTitle, { color: textColor }]} numberOfLines={1}>{event.title}</Text><Text style={styles.editHint}>✎</Text></View>
                  {isAdmin && <Text style={{ fontSize: 10, color: subTextColor, marginTop: 1 }}>{event.unionName}</Text>}
                  {event.parentEventTitle && <Text style={styles.eventParent}>В рамках: {event.parentEventTitle}</Text>}
                  <Text style={[styles.cardDetail, { color: subTextColor }]}>{event.timeOfDay || 'Время не указано'} | {event.location}</Text>
                  <Text style={[styles.cardDetail, { color: subTextColor }]}>Участников: {event.expectedParticipants}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      <View style={[styles.sectionCard, { backgroundColor: cardBg }, showUpcoming && { flex: 1 }]}>
        <TouchableOpacity style={styles.sectionHeader} onPress={() => setShowUpcoming(!showUpcoming)}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>📋 Ближайшие мероприятия</Text>
          <Text style={{ color: subTextColor }}>{showUpcoming ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {showUpcoming && (
          <ScrollView style={styles.upcomingScroll} contentContainerStyle={{ paddingBottom: 20 }} nestedScrollEnabled>
            {upcomingEvents.map(event => (
              <TouchableOpacity key={event.id} style={[styles.compactCard, { borderLeftColor: event.unionColor, backgroundColor: isDark ? '#1A1A2E' : '#FAFAFA' }]} onPress={() => handleEditEvent(event)}>
                <View style={styles.cardHeader}><Text style={[styles.cardTitle, { color: textColor }]} numberOfLines={1}>{event.title}</Text><Text style={[styles.cardDate, { color: subTextColor }]}>{formatDate(event.startDate)}</Text></View>
                {isAdmin && <Text style={{ fontSize: 10, color: subTextColor, marginTop: 1 }}>{event.unionName}</Text>}
                <Text style={[styles.cardDetail, { color: subTextColor }]}>{event.timeOfDay} | {event.location}</Text>
              </TouchableOpacity>
            ))}
            {upcomingEvents.length === 0 && <Text style={styles.upcomingEmpty}>Нет запланированных мероприятий</Text>}
          </ScrollView>
        )}
      </View>

      <EventForm
        visible={showForm} onClose={() => { setShowForm(false); setEditingEvent(null); }}
        onSave={handleSaveEvent} onDelete={handleDeleteEvent} onCopy={handleCopyEvent}
        initialDate={selectedDate} editEvent={editingEvent}
        existingEvents={events}
        currentUserId={user?.id} isAdmin={isAdmin} allEvents={events}
        userColor={user?.color || '#E74C3C'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  adminBanner: { padding: 10, backgroundColor: '#4A90D9', alignItems: 'center' },
  adminBannerText: { color: 'white', fontSize: 13, fontWeight: '600' },
  filters: { flexDirection: 'row', justifyContent: 'space-around', padding: 12, borderBottomWidth: 1 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterText: { fontSize: 13 },
  sectionCard: { marginHorizontal: 12, marginTop: 8, borderRadius: 12, overflow: 'hidden' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  sectionTitle: { fontWeight: 'bold', fontSize: 14 },
  dayEventsScroll: { maxHeight: 200, paddingHorizontal: 12 },
  upcomingScroll: { flex: 1, paddingHorizontal: 12 },
  compactCard: { borderLeftWidth: 3, paddingLeft: 10, paddingRight: 12, paddingVertical: 8, marginBottom: 8, borderRadius: 6 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '600', fontSize: 13, flex: 1 },
  editHint: { fontSize: 14, color: '#4A90D9', paddingLeft: 8 },
  cardDate: { fontSize: 11 },
  cardDetail: { fontSize: 11, marginTop: 2 },
  eventParent: { fontSize: 11, color: '#4A90D9', marginTop: 1, marginBottom: 2 },
  upcomingEmpty: { textAlign: 'center', color: '#999', fontSize: 13, marginTop: 20 },
});