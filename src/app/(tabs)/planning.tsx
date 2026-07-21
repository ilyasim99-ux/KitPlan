import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import EventForm from '../../components/EventForm';
import { useAuth } from '../../contexts/AuthContext';
import { Event, getMarkedDates } from '../../services/eventsService';
import { eventsStore } from '../../services/eventsStore';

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

  useEffect(() => {
    eventsStore.load().then(setEvents);
    return eventsStore.subscribe(setEvents);
  }, []);

  const filteredEvents = useMemo(() => {
    let result = events;
    if (!isAdmin && !showAll) result = result.filter(e => e.unionId === user?.id);
    return result;
  }, [events, showAll, user, isAdmin]);

  const markedDates = useMemo(() => getMarkedDates(filteredEvents), [filteredEvents]);

  const upcomingEvents = useMemo(() => {
    return filteredEvents
      .filter(e => e.status !== 'cancelled')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 10);
  }, [filteredEvents]);

  const handleDayPress = (day: any) => {
    setSelectedDate(day.dateString);
    setSelectedEvents(filteredEvents.filter(e => e.startDate === day.dateString));
    setShowDayEvents(true);
  };

  const handleAddEvent = () => { setEditingEvent(null); setShowForm(true); };
  const handleEditEvent = (event: Event) => { setEditingEvent(event); setShowForm(true); };

  const handleSaveEvent = (eventData: any) => {
    const typeLabels: Record<string, string> = {
      rehearsal: 'Репетиция', lesson: 'Занятие', meeting: 'Встреча',
      concert: 'Концерт', contest: 'Конкурс', custom: eventData.customDescription || 'Свой формат',
    };
    if (eventData.id) {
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
      const parentEvent = eventData.parentEventId ? events.find(e => e.id === eventData.parentEventId) : null;
      eventsStore.add({
        id: Date.now().toString(),
        unionId: eventData.unionId || user?.id || '',
        unionName: eventData.unionName || user?.name || '',
        unionColor: parentEvent ? parentEvent.unionColor : (eventData.unionColor || user?.color || '#000'),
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
    dates.forEach(date => {
      eventsStore.add({ ...event, id: Date.now().toString() + Math.random().toString(36).substr(2, 9), startDate: date, endDate: date, status: 'planned', actualParticipants: undefined, confirmedAt: undefined, budgetSpent: undefined });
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
        current={new Date().toISOString().split('T')[0]} minDate={'2020-01-01'} maxDate={`${new Date().getFullYear() + 2}-12-31`}
        onDayPress={handleDayPress}
        markedDates={{ ...markedDates, [selectedDate]: { ...(markedDates[selectedDate] || {}), selected: true, selectedColor: '#4A90D9' } }}
        markingType="multi-dot"
        theme={calTheme}
      />

      {selectedEvents.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
          <TouchableOpacity style={styles.sectionHeader} onPress={() => setShowDayEvents(!showDayEvents)}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              📅 Мероприятия {selectedDate ? formatDate(selectedDate) : ''}
            </Text>
            <Text style={{ color: subTextColor }}>{showDayEvents ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {showDayEvents && (
            <ScrollView style={styles.dayEventsScroll} nestedScrollEnabled>
              {selectedEvents.map(event => (
                <TouchableOpacity key={event.id} style={[styles.eventCard, { borderLeftColor: event.unionColor, backgroundColor: isDark ? '#1A1A2E' : '#FAFAFA' }]} onPress={() => handleEditEvent(event)}>
                  <View style={styles.eventHeader}>
                    <Text style={[styles.eventTitle, { color: textColor }]}>{event.title}</Text>
                    <Text style={styles.editHint}>✎</Text>
                  </View>
                  {isAdmin && <Text style={{ fontSize: 11, color: subTextColor, marginTop: 1 }}>{event.unionName}</Text>}
                  {event.parentEventTitle && <Text style={styles.eventParent}>В рамках: {event.parentEventTitle}</Text>}
                  <Text style={[styles.eventDetail, { color: subTextColor }]}>{event.timeOfDay || 'Время не указано'} | {event.location}</Text>
                  <Text style={[styles.eventDetail, { color: subTextColor }]}>Участников: {event.expectedParticipants}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
        <TouchableOpacity style={styles.sectionHeader} onPress={() => setShowUpcoming(!showUpcoming)}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>📋 Ближайшие мероприятия</Text>
          <Text style={{ color: subTextColor }}>{showUpcoming ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {showUpcoming && (
          <ScrollView style={styles.upcomingScroll} contentContainerStyle={{ paddingBottom: 70 }} nestedScrollEnabled>
            {upcomingEvents.map(event => (
              <TouchableOpacity key={event.id} style={[styles.upcomingCard, { borderLeftColor: event.unionColor, backgroundColor: isDark ? '#1A1A2E' : '#FAFAFA' }]} onPress={() => handleEditEvent(event)}>
                <View style={styles.upcomingHeader}>
                  <Text style={[styles.upcomingEventTitle, { color: textColor }]}>{event.title}</Text>
                  <Text style={[styles.upcomingDate, { color: subTextColor }]}>{formatDate(event.startDate)}</Text>
                </View>
                {isAdmin && <Text style={{ fontSize: 10, color: subTextColor, marginTop: 1 }}>{event.unionName}</Text>}
                <Text style={[styles.upcomingDetail, { color: subTextColor }]}>{event.timeOfDay} | {event.location}</Text>
              </TouchableOpacity>
            ))}
            {upcomingEvents.length === 0 && <Text style={styles.upcomingEmpty}>Нет запланированных мероприятий</Text>}
          </ScrollView>
        )}
      </View>

      <TouchableOpacity style={styles.addButton} onPress={handleAddEvent}>
        <Text style={styles.addButtonText}>+ Добавить мероприятие</Text>
      </TouchableOpacity>

      <EventForm
        visible={showForm} onClose={() => { setShowForm(false); setEditingEvent(null); }}
        onSave={handleSaveEvent} onDelete={handleDeleteEvent} onCopy={handleCopyEvent}
        initialDate={selectedDate} editEvent={editingEvent}
        existingEvents={events.filter(e => e.unionId === user?.id)}
        currentUserId={user?.id} isAdmin={isAdmin} allEvents={events}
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
  upcomingScroll: { maxHeight: 300, paddingHorizontal: 12 },
  eventCard: { borderLeftWidth: 3, paddingLeft: 10, paddingRight: 12, paddingVertical: 8, marginBottom: 8, borderRadius: 6 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eventTitle: { fontWeight: '600', fontSize: 14, flex: 1 },
  editHint: { fontSize: 16, color: '#4A90D9', paddingLeft: 8 },
  eventParent: { fontSize: 11, color: '#4A90D9', marginTop: 1, marginBottom: 2 },
  eventDetail: { fontSize: 12, marginTop: 2 },
  upcomingCard: { borderLeftWidth: 3, paddingLeft: 10, paddingRight: 12, paddingVertical: 8, marginBottom: 8, borderRadius: 6 },
  upcomingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  upcomingEventTitle: { fontWeight: '600', fontSize: 13, flex: 1 },
  upcomingDate: { fontSize: 11 },
  upcomingDetail: { fontSize: 11, marginTop: 2 },
  upcomingEmpty: { textAlign: 'center', color: '#999', fontSize: 13, marginTop: 8 },
  addButton: { position: 'absolute', bottom: 15, left: 25, right: 25, backgroundColor: 'rgba(74, 144, 217, 0.95)', padding: 14, borderRadius: 12, alignItems: 'center', elevation: 4 },
  addButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});