import { api } from './api';
import { Event, MOCK_EVENTS } from './eventsService';

type Listener = (events: Event[]) => void;

class EventsStore {
  private events: Event[] = [];
  private listeners: Listener[] = [];
  private loaded = false;

  subscribe(listener: Listener): () => void {
    this.listeners.push(listener);
    if (this.loaded) listener([...this.events]);
    return () => { this.listeners = this.listeners.filter(l => l !== listener); };
  }

  async load(): Promise<Event[]> {
    try {
      const serverEvents = await api.getEvents();
      this.events = serverEvents;
      this.loaded = true;
      this.notify();
      return [...this.events];
    } catch (e) {
      console.log('Ошибка загрузки с сервера, используем моки:', e);
      this.events = [...MOCK_EVENTS];
      this.loaded = true;
      this.notify();
      return [...this.events];
    }
  }

  getAll(): Event[] { return [...this.events]; }

  async add(event: Event): Promise<void> {
    try {
      const created = await api.createEvent({
        title: event.title,
        type: event.type,
        customDescription: event.customDescription,
        startDate: event.startDate,
        endDate: event.endDate,
        level: event.level,
        format: event.format,
        timeOfDay: event.timeOfDay,
        location: event.location,
        expectedParticipants: event.expectedParticipants,
        audience: event.audience,
        parentEventId: event.parentEventId,
        parentEventTitle: event.parentEventTitle,
        budgetPlanned: event.budgetPlanned,
        budgetSpent: event.budgetSpent,
        unionId: event.unionId,
        unionName: event.unionName,
        unionColor: event.unionColor,
      });
      this.events.push(created);
      this.notify();
    } catch (e) {
      console.log('Ошибка создания:', e);
      this.events.push(event);
      this.notify();
    }
  }

  async update(eventId: string, updates: Partial<Event>): Promise<void> {
    try {
      const updated = await api.updateEvent(eventId, {
        title: updates.title,
        type: updates.type,
        customDescription: updates.customDescription,
        startDate: updates.startDate,
        endDate: updates.endDate,
        level: updates.level,
        format: updates.format,
        timeOfDay: updates.timeOfDay,
        location: updates.location,
        expectedParticipants: updates.expectedParticipants,
        audience: updates.audience,
        parentEventId: updates.parentEventId,
        parentEventTitle: updates.parentEventTitle,
        budgetPlanned: updates.budgetPlanned,
        budgetSpent: updates.budgetSpent,
        unionColor: updates.unionColor,
      });
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.notify();
    } catch (e) {
      console.log('Ошибка обновления:', e);
      this.events = this.events.map(e => e.id === eventId ? { ...e, ...updates } : e);
      this.notify();
    }
  }

  async remove(eventId: string): Promise<void> {
    try {
      await api.deleteEvent(eventId);
    } catch (e) {
      console.log('Ошибка удаления:', e);
    }
    this.events = this.events.filter(e => e.id !== eventId);
    this.notify();
  }

  confirm(eventId: string, actualParticipants: number): void {
    api.confirmEvent(eventId, actualParticipants).then(updated => {
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.notify();
    }).catch(() => {
      this.update(eventId, { status: 'confirmed', actualParticipants, confirmedAt: new Date().toISOString() });
    });
  }

  cancel(eventId: string): void {
    api.cancelEvent(eventId).then(updated => {
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.notify();
    }).catch(() => {
      this.update(eventId, { status: 'cancelled' });
    });
  }

  restore(eventId: string): void {
    this.update(eventId, { status: 'planned', actualParticipants: undefined, confirmedAt: undefined });
  }

  getPending(unionId?: string): Event[] {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const currentTime = now.getHours() * 60 + now.getMinutes();
    let result = this.events.filter(e => {
      if (e.status === 'confirmed' || e.status === 'cancelled') return false;
      const eventDate = e.startDate;
      if (eventDate > today) return false;
      if (eventDate < today) return true;
      if (eventDate === today && e.timeOfDay) {
        const parts = e.timeOfDay.split('-');
        if (parts.length === 2) {
          const [toH, toM] = parts[1].trim().split(':').map(Number);
          if (currentTime >= toH * 60 + toM + 10) return true;
        }
      }
      return false;
    });
    if (unionId) result = result.filter(e => e.unionId === unionId);
    return result;
  }

  getConfirmed(unionId?: string): Event[] {
    let result = this.events.filter(e => e.status === 'confirmed');
    if (unionId) result = result.filter(e => e.unionId === unionId);
    return result;
  }

  getCancelled(unionId?: string): Event[] {
    let result = this.events.filter(e => e.status === 'cancelled');
    if (unionId) result = result.filter(e => e.unionId === unionId);
    return result;
  }

  private notify(): void {
    const copy = [...this.events];
    this.listeners.forEach(l => l(copy));
  }
}

export const eventsStore = new EventsStore();