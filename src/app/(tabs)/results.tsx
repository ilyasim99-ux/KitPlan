import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ConfirmationForm from '../../components/ConfirmationForm';
import EventForm from '../../components/EventForm';
import { useAuth } from '../../contexts/AuthContext';
import { Event } from '../../services/eventsService';
import { eventsStore } from '../../services/eventsStore';

function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

export default function ResultsScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [events, setEvents] = useState<Event[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'confirmed' | 'cancelled'>('pending');
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  useEffect(() => {
    eventsStore.load().then(setEvents);
    const unsub = eventsStore.subscribe(setEvents);
    return unsub;
  }, []);

  const pendingEvents = useMemo(() => eventsStore.getPending(isAdmin ? undefined : user?.id), [events, user]);
  const confirmedEvents = useMemo(() => eventsStore.getConfirmed(isAdmin ? undefined : user?.id), [events, user]);
  const cancelledEvents = useMemo(() => eventsStore.getCancelled(isAdmin ? undefined : user?.id), [events, user]);

  const handleOpenConfirmation = (event: Event) => { setSelectedEvent(event); setReadOnly(false); setShowConfirm(true); };
  const handleViewEvent = (event: Event) => { setSelectedEvent(event); setReadOnly(true); setShowConfirm(true); };
  const handleConfirm = (eventId: string, actualParticipants: number) => { eventsStore.confirm(eventId, actualParticipants); setShowConfirm(false); setSelectedEvent(null); };
  const handleCancel = (eventId: string) => { eventsStore.cancel(eventId); setShowConfirm(false); setSelectedEvent(null); };
  const handleRestore = (eventId: string) => { eventsStore.restore(eventId); setShowConfirm(false); setSelectedEvent(null); };
  const handleRejectConfirmed = (eventId: string) => { eventsStore.cancel(eventId); setShowConfirm(false); setSelectedEvent(null); };
  const handleDeleteForever = (eventId: string) => { eventsStore.remove(eventId); setShowConfirm(false); setSelectedEvent(null); };
  const handleEditRequest = (event: Event) => { setEditingEvent(event); setShowEditForm(true); };

  const handleSaveEditedEvent = (eventData: any) => {
    const typeLabels: Record<string, string> = {
      rehearsal: 'Репетиция', lesson: 'Занятие', meeting: 'Встреча',
      concert: 'Концерт', contest: 'Конкурс', custom: eventData.customDescription || 'Свой формат',
    };
    const parentEvent = eventData.parentEventId ? events.find(e => e.id === eventData.parentEventId) : null;
    eventsStore.update(eventData.id, {
      title: typeLabels[eventData.type] || eventData.type, type: eventData.type,
      customDescription: eventData.customDescription, startDate: eventData.startDate, endDate: eventData.endDate,
      level: eventData.level, format: eventData.format, timeOfDay: eventData.timeOfDay,
      location: eventData.location, expectedParticipants: eventData.expectedParticipants,
      audience: eventData.audience, parentEventId: eventData.parentEventId,
      parentEventTitle: eventData.parentEventTitle,
      unionColor: parentEvent ? parentEvent.unionColor : eventData.unionColor,
      budgetPlanned: eventData.budgetPlanned, budgetSpent: eventData.budgetSpent,
    });
    setShowEditForm(false); setEditingEvent(null);
  };

  const getEventsForTab = () => {
    switch (activeTab) { case 'pending': return pendingEvents; case 'confirmed': return confirmedEvents; case 'cancelled': return cancelledEvents; }
  };

  const renderBudget = (item: Event) => {
    if (!isAdmin) return null;
    return (
      <View style={{ marginTop: 4 }}>
        <Text style={styles.detailText}>💰 Бюджет план: {item.budgetPlanned != null ? `${item.budgetPlanned} ₽` : '0 ₽'}</Text>
        {item.budgetSpent != null && (
          <Text style={styles.detailText}>💸 Бюджет факт: {item.budgetSpent} ₽</Text>
        )}
      </View>
    );
  };

  const renderEventCard = (item: Event) => {
    const isPending = activeTab === 'pending';
    const isConfirmed = activeTab === 'confirmed';
    const isCancelled = activeTab === 'cancelled';

    if (isPending) {
      const isOverdue = item.startDate < new Date().toISOString().split('T')[0];
      return (
        <TouchableOpacity style={[styles.pendingCard, isOverdue && styles.overdueCard]} onPress={() => handleOpenConfirmation(item)}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardDot, { backgroundColor: item.unionColor }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {isAdmin && <Text style={styles.cardSubtitle}>{item.unionName}</Text>}
              {item.parentEventTitle && <Text style={styles.cardParent}>В рамках: {item.parentEventTitle}</Text>}
              <Text style={styles.cardDate}>{formatDate(item.startDate)} | {item.timeOfDay}</Text>
            </View>
            <View style={[styles.statusBadge, isOverdue ? styles.overdueBadge : styles.pendingBadge]}>
              <Text style={styles.statusText}>{isOverdue ? 'Просрочено' : 'Ожидает'}</Text>
            </View>
          </View>
          <View style={styles.cardDetails}>
            <Text style={styles.detailText}>📍 {item.location}</Text>
            <Text style={styles.detailText}>👥 Ожидалось: {item.expectedParticipants} чел.</Text>
            {renderBudget(item)}
          </View>
        </TouchableOpacity>
      );
    }

    if (isConfirmed) {
      const actual = item.actualParticipants || 0; const expected = item.expectedParticipants;
      const diffColor = actual >= expected ? '#27AE60' : '#E74C3C';
      return (
        <TouchableOpacity style={styles.confirmedCard} onPress={() => isAdmin ? handleOpenConfirmation(item) : handleViewEvent(item)}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardDot, { backgroundColor: item.unionColor }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: '#7F8C8D' }]}>{item.title}</Text>
              {isAdmin && <Text style={styles.cardSubtitle}>{item.unionName}</Text>}
              {item.parentEventTitle && <Text style={styles.cardParent}>В рамках: {item.parentEventTitle}</Text>}
              <Text style={styles.cardDate}>{formatDate(item.startDate)} | {item.timeOfDay}</Text>
            </View>
            <View style={styles.confirmedBadge}><Text style={styles.confirmedBadgeText}>✓ Подтверждено</Text></View>
          </View>
          <View style={styles.cardDetails}>
            <Text style={styles.detailText}>📍 {item.location}</Text>
            <Text style={styles.detailText}>👥 Факт: <Text style={{ color: diffColor, fontWeight: 'bold' }}>{actual} чел.</Text>{actual !== expected && ` (ожидалось ${expected})`}</Text>
            {renderBudget(item)}
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity style={styles.cancelledCard} onPress={() => isAdmin ? handleOpenConfirmation(item) : handleViewEvent(item)}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardDot, { backgroundColor: '#BDC3C7' }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: '#95A5A6', textDecorationLine: 'line-through' }]}>{item.title}</Text>
            {isAdmin && <Text style={styles.cardSubtitle}>{item.unionName}</Text>}
            {item.parentEventTitle && <Text style={styles.cardParent}>В рамках: {item.parentEventTitle}</Text>}
            <Text style={styles.cardDate}>{formatDate(item.startDate)} | {item.timeOfDay}</Text>
          </View>
          <View style={styles.cancelledBadge}><Text style={styles.cancelledBadgeText}>Неподтв.</Text></View>
        </View>
        <View style={styles.cardDetails}>
          <Text style={styles.detailText}>📍 {item.location}</Text>
          <Text style={styles.detailText}>👥 Ожидалось: {item.expectedParticipants} чел.</Text>
          {renderBudget(item)}
        </View>
      </TouchableOpacity>
    );
  };

  const hasAnyEvents = pendingEvents.length > 0 || confirmedEvents.length > 0 || cancelledEvents.length > 0;

  return (
    <View style={styles.container}>
      {!hasAnyEvents ? (
        <View style={styles.empty}><Text style={styles.emptyText}>Нет завершённых мероприятий</Text></View>
      ) : (
        <>
          <View style={styles.tabs}>
            <TouchableOpacity style={[styles.tab, activeTab === 'pending' && styles.tabActive]} onPress={() => setActiveTab('pending')}>
              <Text style={[styles.tabText, activeTab === 'pending' && styles.tabTextActive]}>🔔 Ожидают ({pendingEvents.length})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, activeTab === 'confirmed' && styles.tabActive]} onPress={() => setActiveTab('confirmed')}>
              <Text style={[styles.tabText, activeTab === 'confirmed' && styles.tabTextActive]}>✅ Подтв. ({confirmedEvents.length})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, activeTab === 'cancelled' && styles.tabActive]} onPress={() => setActiveTab('cancelled')}>
              <Text style={[styles.tabText, activeTab === 'cancelled' && styles.tabTextActive]}>❌ Неподтв. ({cancelledEvents.length})</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.scrollView} contentContainerStyle={{ padding: 16 }}>
            {getEventsForTab().map(item => <View key={item.id}>{renderEventCard(item)}</View>)}
          </ScrollView>
        </>
      )}

      {!isAdmin && (
        <ConfirmationForm visible={showConfirm} onClose={() => { setShowConfirm(false); setSelectedEvent(null); }} onConfirm={handleConfirm} onCancel={handleCancel} event={selectedEvent} readOnly={readOnly} />
      )}
      {isAdmin && showConfirm && selectedEvent && selectedEvent.status !== 'confirmed' && selectedEvent.status !== 'cancelled' && (
        <ConfirmationForm visible={showConfirm} onClose={() => { setShowConfirm(false); setSelectedEvent(null); }} onConfirm={handleConfirm} onCancel={handleCancel} event={selectedEvent} readOnly={false} adminMode={true} onEditRequest={handleEditRequest} />
      )}
      {isAdmin && showConfirm && selectedEvent && (selectedEvent.status === 'confirmed' || selectedEvent.status === 'cancelled') && (
        <ConfirmationForm visible={showConfirm} onClose={() => { setShowConfirm(false); setSelectedEvent(null); }} onConfirm={handleConfirm} onCancel={handleCancel} event={selectedEvent} readOnly={true} adminMode={true} showAdminActions={true} onRestore={handleRestore} onRejectConfirmed={handleRejectConfirmed} onDeleteForever={handleDeleteForever} onEditRequest={handleEditRequest} />
      )}
      {isAdmin && (
        <EventForm visible={showEditForm} onClose={() => { setShowEditForm(false); setEditingEvent(null); }} onSave={handleSaveEditedEvent} initialDate="" editEvent={editingEvent} existingEvents={events.filter(e => e.id !== editingEvent?.id)} currentUserId={editingEvent?.unionId} isAdmin={true} allEvents={events} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  tabs: { flexDirection: 'row', backgroundColor: 'white', padding: 4, margin: 12, borderRadius: 12 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#4A90D9' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#7F8C8D' },
  tabTextActive: { color: 'white' },
  scrollView: { flex: 1 },
  pendingCard: { backgroundColor: 'white', borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#E74C3C', elevation: 2 },
  overdueCard: { borderLeftColor: '#C0392B', backgroundColor: '#FFF5F5' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cardDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#2C3E50', flex: 1 },
  cardSubtitle: { fontSize: 12, color: '#7F8C8D' },
  cardParent: { fontSize: 11, color: '#4A90D9', marginTop: 1 },
  cardDate: { fontSize: 13, color: '#7F8C8D', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  pendingBadge: { backgroundColor: '#F39C12' },
  overdueBadge: { backgroundColor: '#E74C3C' },
  statusText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  cardDetails: { marginTop: 4 },
  detailText: { fontSize: 13, color: '#555', marginTop: 3 },
  confirmedCard: { backgroundColor: 'white', borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#95A5A6', opacity: 0.85 },
  confirmedBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#27AE60' },
  confirmedBadgeText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  cancelledCard: { backgroundColor: '#F9F9F9', borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#BDC3C7', opacity: 0.7 },
  cancelledBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#95A5A6' },
  cancelledBadgeText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#999' },
});