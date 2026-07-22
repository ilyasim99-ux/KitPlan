import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';
import { Event, MOCK_EVENTS } from './eventsService';

type Listener = (events: Event[]) => void;
const CACHE_KEY = '@kitplan_events_cache';
const CACHE_TIMESTAMP_KEY = '@kitplan_events_cache_timestamp';
const CACHE_DURATION = 5 * 60 * 1000; // 5 минут кэш считается актуальным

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
    // 1. Сначала загружаем из кэша (мгновенно)
    const cachedEvents = await this.loadFromCache();
    if (cachedEvents && cachedEvents.length > 0) {
      this.events = cachedEvents;
      this.loaded = true;
      this.notify(); // Показываем кэш сразу
    }

    // 2. Потом пытаемся загрузить с сервера (в фоне)
    try {
      const serverEvents = await api.getEvents();
      if (serverEvents && serverEvents.length > 0) {
        this.events = serverEvents;
        await this.saveToCache(serverEvents); // Обновляем кэш
      }
    } catch (e) {
      console.log('Ошибка загрузки с сервера:', e);
      // Если кэш пустой и сервер недоступен — используем моки
      if (!this.events || this.events.length === 0) {
        if (!this.loaded) {
          console.log('Первая загрузка — используем моки');
          this.events = [...MOCK_EVENTS];
        }
      }
    }

    this.loaded = true;
    this.notify();
    return [...this.events];
  }

  getAll(): Event[] { return [...this.events]; }

  async add(event: Event): Promise<void> {
    // 1. Сразу добавляем локально
    this.events = [...this.events, event];
    this.notify();
    await this.saveToCache(this.events); // Сохраняем в кэш

    // 2. В фоне отправляем на сервер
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
        await this.saveToCache(this.events);
        this.notify();
      }
    } catch (e) {
      console.log('Ошибка создания:', e);
    }
  }

  async update(eventId: string, updates: Partial<Event>): Promise<void> {
    // 1. Сразу обновляем локально
    this.events = this.events.map(e => e.id === eventId ? { ...e, ...updates } : e);
    this.notify();
    await this.saveToCache(this.events); // Сохраняем в кэш

    // 2. В фоне отправляем на сервер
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
      await this.saveToCache(this.events);
      this.notify();
    } catch (e) {
      console.log('Ошибка обновления:', e);
    }
  }

  async remove(eventId: string): Promise<void> {
    // 1. Сразу удаляем локально
    this.events = this.events.filter(e => e.id !== eventId);
    this.notify();
    await this.saveToCache(this.events); // Сохраняем в кэш

    // 2. В фоне удаляем с сервера
    try {
      await api.deleteEvent(eventId);
    } catch (e) {
      console.log('Ошибка удаления:', e);
    }
  }

  confirm(eventId: string, actualParticipants: number): void {
    this.events = this.events.map(e => e.id === eventId ? {
      ...e, status: 'confirmed' as const, actualParticipants, confirmedAt: new Date().toISOString()
    } : e);
    this.notify();
    this.saveToCache(this.events);

    api.confirmEvent(eventId, actualParticipants).then(updated => {
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.saveToCache(this.events);
      this.notify();
    }).catch((e) => {
      console.log('Ошибка подтверждения:', e);
    });
  }

  cancel(eventId: string): void {
    this.events = this.events.map(e => e.id === eventId ? { ...e, status: 'cancelled' as const } : e);
    this.notify();
    this.saveToCache(this.events);

    api.cancelEvent(eventId).then(updated => {
      this.events = this.events.map(e => e.id === eventId ? updated : e);
      this.saveToCache(this.events);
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

  // ====== Приватные методы для кэша ======
  
  private async loadFromCache(): Promise<Event[] | null> {
    try {
      const timestampStr = await AsyncStorage.getItem(CACHE_TIMESTAMP_KEY);
      const cachedStr = await AsyncStorage.getItem(CACHE_KEY);
      
      if (!cachedStr) return null;
      
      // Проверяем, не устарел ли кэш
      if (timestampStr) {
        const timestamp = parseInt(timestampStr);
        if (Date.now() - timestamp > CACHE_DURATION) {
          console.log('Кэш устарел');
        }
      }
      
      return JSON.parse(cachedStr);
    } catch (e) {
      console.log('Ошибка загрузки из кэша:', e);
      return null;
    }
  }

  private async saveToCache(events: Event[]): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(events));
      await AsyncStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
    } catch (e) {
      console.log('Ошибка сохранения в кэш:', e);
    }
  }

  private notify(): void {
    const copy = [...this.events];
    this.listeners.forEach(l => l(copy));
  }
}

export const eventsStore = new EventsStore();