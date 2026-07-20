import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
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
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [showAll, setShowAll] = useState(isAdmin);
  const [showOwn, setShowOwn] = useState(!isAdmin);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<Event[]>([]);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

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

  const handleDayPress = (day: any) => {
    setSelectedDate(day.dateString);
    setSelectedEvents(filteredEvents.filter(e => e.startDate === day.dateString));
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
      eventsStore.add({
        ...event,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        startDate: date,
        endDate: date,
        status: 'planned',
        actualParticipants: undefined,
        confirmedAt: undefined,
        budgetSpent: undefined,
      });
    });
    setShowForm(false); setEditingEvent(null);
  };

  const handleDeleteEvent = (eventId: string) => {
    eventsStore.remove(eventId);
    setShowForm(false); setEditingEvent(null);
  };

  return (
    <View style={styles.container}>
      {isAdmin ? (
        <View style={styles.adminBanner}><Text style={styles.adminBannerText}>👑 Режим администратора — видны все мероприятия</Text></View>
      ) : (
        <View style={styles.filters}>
          <View style={styles.filterRow}><Text style={styles.filterText}>Мои мероприятия</Text><Switch value={showOwn} onValueChange={(v) => { setShowOwn(v); if (v) setShowAll(false); }} trackColor={{ false: '#DDD', true: '#4A90D9' }} /></View>
          <View style={styles.filterRow}><Text style={styles.filterText}>Все мероприятия КиТа</Text><Switch value={showAll} onValueChange={(v) => { setShowAll(v); if (v) setShowOwn(true); }} trackColor={{ false: '#DDD', true: '#4A90D9' }} /></View>
        </View>
      )}

      <Calendar
        current={new Date().toISOString().split('T')[0]} minDate={'2020-01-01'} maxDate={`${new Date().getFullYear() + 2}-12-31`}
        onDayPress={handleDayPress}
        markedDates={{ ...markedDates, [selectedDate]: { ...(markedDates[selectedDate] || {}), selected: true, selectedColor: '#4A90D9' } }}
        markingType="multi-dot"
        theme={{ todayTextColor: '#4A90D9', selectedDayBackgroundColor: '#4A90D9', arrowColor: '#4A90D9', selectedDayTextColor: '#FFF' }}
      />

      {selectedEvents.length > 0 && (
        <View style={styles.eventsList}>
          <Text style={styles.eventsTitle}>Мероприятия {selectedDate ? formatDate(selectedDate) : ''}:</Text>
          {selectedEvents.map(event => (
            <TouchableOpacity key={event.id} style={[styles.eventCard, { borderLeftColor: event.unionColor }]} onPress={() => handleEditEvent(event)}>
              <View style={styles.eventHeader}><Text style={styles.eventTitle}>{event.title}</Text><Text style={styles.editHint}>✎</Text></View>
              {event.parentEventTitle && <Text style={styles.eventParent}>В рамках: {event.parentEventTitle}</Text>}
              <Text style={styles.eventDetail}>{event.timeOfDay || 'Время не указано'} | {event.location}</Text>
              <Text style={styles.eventDetail}>Участников: {event.expectedParticipants}</Text>
              <Text style={styles.eventDetail}>Уровень: {event.level} | {event.format}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.addButton} onPress={handleAddEvent}><Text style={styles.addButtonText}>+ Добавить мероприятие</Text></TouchableOpacity>

      <EventForm
        visible={showForm}
        onClose={() => { setShowForm(false); setEditingEvent(null); }}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        onCopy={handleCopyEvent}
        initialDate={selectedDate}
        editEvent={editingEvent}
        existingEvents={events.filter(e => e.unionId === user?.id)}
        currentUserId={user?.id}
        isAdmin={isAdmin}
        allEvents={events}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  adminBanner: { padding: 10, backgroundColor: '#4A90D9', alignItems: 'center' },
  adminBannerText: { color: 'white', fontSize: 13, fontWeight: '600' },
  filters: { flexDirection: 'row', justifyContent: 'space-around', padding: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterText: { fontSize: 13, color: '#555' },
  eventsList: { padding: 16, backgroundColor: 'white', marginHorizontal: 12, marginTop: 8, borderRadius: 12, maxHeight: 200 },
  eventsTitle: { fontWeight: 'bold', fontSize: 14, marginBottom: 8, color: '#2C3E50' },
  eventCard: { borderLeftWidth: 3, paddingLeft: 10, paddingVertical: 8, marginBottom: 8, backgroundColor: '#FAFAFA', borderRadius: 6 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eventTitle: { fontWeight: '600', fontSize: 14, color: '#2C3E50', flex: 1 },
  editHint: { fontSize: 16, color: '#4A90D9', paddingLeft: 8 },
  eventParent: { fontSize: 11, color: '#4A90D9', marginTop: 1, marginBottom: 2 },
  eventDetail: { fontSize: 12, color: '#7F8C8D', marginTop: 2 },
  addButton: { position: 'absolute', bottom: 20, left: 20, right: 20, backgroundColor: '#4A90D9', padding: 16, borderRadius: 12, alignItems: 'center', elevation: 4 },
  addButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});