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
    console.log('Ошибка загрузки с сервера:', e);
    if (!this.loaded) {
      console.log('Первая загрузка — используем моки');
      this.events = [...MOCK_EVENTS];
    } else {
      console.log('Оставляем текущие данные');
    }
    this.loaded = true;
    this.notify();
    return [...this.events];
  }
}

  getAll(): Event[] { return [...this.events]; }

  async add(event: Event): Promise<void> {
    // 1. Сразу добавляем локально — мгновенное отображение
    this.events = [...this.events, event];
    this.notify();

    // 2. В фоне отправляем в Supabase
    try {
      const created = await api.createEvent({
        title: event.title, type: event.type,
        customDescription: event.customDescription,
        startDate: event.startDate, endDate: event.endDate,
        level: event.level, format: event.format,
        timeOfDay: event.timeOfDay, location: event.location,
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
      // Заменяем локальную копию на серверную
      const index = this.events.findIndex(e => e.id === event.id);
      if (index !== -1) {
        this.events = [...this.events.slice(0, index), created, ...this.events.slice(index + 1)];
      }
      this.notify();
    } catch (e) {
      console.log('Ошибка создания:', e);
    }
  }

  async update(eventId: string, updates: Partial<Event>): Promise<void> {
    // 1. Сразу обновляем локально
    this.events = this.events.map(e => e.id === eventId ? { ...e, ...updates } : e);
    this.notify();

    // 2. В фоне отправляем в Supabase
    try {
      const updated = await api.updateEvent(eventId, {
        title: updates.title, type: updates.type,
        customDescription: updates.customDescription,
        startDate: updates.startDate, endDate: updates.endDate,
        level: updates.level, format: updates.format,
        timeOfDay: updates.timeOfDay, location: updates.location,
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
    }
  }

  async remove(eventId: string): Promise<void> {
    // 1. Сразу удаляем локально
    this.events = this.events.filter(e => e.id !== eventId);
    this.notify();

    // 2. В фоне удаляем из Supabase
    try {
      await api.deleteEvent(eventId);
    } catch (e) {
      console.log('Ошибка удаления:', e);
    }
  }

  confirm(eventId: string, actualParticipants: number): void {
    // 1. Сразу обновляем локально
    this.events = this.events.map(e => e.id === eventId ? {
      ...e, status: 'confirmed' as const, actualParticipants, confirmedAt: new Date().toISOString()
    } : e);
    this.notify();

    // 2. В фоне отправляем в Supabase
    api.confirmEvent(eventId, actualParticipants).then(updated => {
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.notify();
    }).catch((e) => {
      console.log('Ошибка подтверждения:', e);
    });
  }

  cancel(eventId: string): void {
    // 1. Сразу обновляем локально
    this.events = this.events.map(e => e.id === eventId ? { ...e, status: 'cancelled' as const } : e);
    this.notify();

    // 2. В фоне отправляем в Supabase
    api.cancelEvent(eventId).then(updated => {
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.notify();
    }).catch((e) => {
      console.log('Ошибка отмены:', e);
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