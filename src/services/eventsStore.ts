import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event, MOCK_EVENTS } from './eventsService';

const STORAGE_KEY = 'events_data';

type Listener = (events: Event[]) => void;

class EventsStore {
  private events: Event[] = [];
  private listeners: Listener[] = [];
  private loaded = false;

  // Подписаться на изменения
  subscribe(listener: Listener): () => void {
    this.listeners.push(listener);
    // Сразу отправляем текущее состояние
    if (this.loaded) {
      listener([...this.events]);
    }
    // Возвращаем функцию отписки
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Загрузить из AsyncStorage
  async load(): Promise<Event[]> {
    if (this.loaded) return [...this.events];
    
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        this.events = JSON.parse(saved);
      } else {
        this.events = [...MOCK_EVENTS];
        await this.save();
      }
    } catch (e) {
      this.events = [...MOCK_EVENTS];
    }
    
    this.loaded = true;
    this.notify();
    return [...this.events];
  }

  // Получить все мероприятия
  getAll(): Event[] {
    return [...this.events];
  }

  // Получить мероприятия объединения
  getByUnion(unionId: string): Event[] {
    return this.events.filter(e => e.unionId === unionId);
  }

  // Добавить мероприятие
  add(event: Event): void {
    this.events.push(event);
    this.save();
    this.notify();
  }

  // Обновить мероприятие
  update(eventId: string, updates: Partial<Event>): void {
    this.events = this.events.map(e => {
      if (e.id === eventId) {
        return { ...e, ...updates };
      }
      return e;
    });
    this.save();
    this.notify();
  }

  // Удалить мероприятие
  remove(eventId: string): void {
    this.events = this.events.filter(e => e.id !== eventId);
    this.save();
    this.notify();
  }

  // Подтвердить мероприятие
  confirm(eventId: string, actualParticipants: number): void {
    this.update(eventId, {
      status: 'confirmed',
      actualParticipants,
      confirmedAt: new Date().toISOString(),
    });
  }

  // Отклонить мероприятие
  cancel(eventId: string): void {
    this.update(eventId, { status: 'cancelled' });
  }

  // Восстановить в planned
  restore(eventId: string): void {
    this.update(eventId, {
      status: 'planned',
      actualParticipants: undefined,
      confirmedAt: undefined,
    });
  }

  // Получить ожидающие подтверждения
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
          const [toHours, toMins] = parts[1].trim().split(':').map(Number);
          const eventEndTime = toHours * 60 + toMins;
          if (currentTime >= eventEndTime + 10) return true;
        }
      }
      return false;
    });

    if (unionId) {
      result = result.filter(e => e.unionId === unionId);
    }

    return result;
  }

  // Получить подтверждённые
  getConfirmed(unionId?: string): Event[] {
    let result = this.events.filter(e => e.status === 'confirmed');
    if (unionId) result = result.filter(e => e.unionId === unionId);
    return result;
  }

  // Получить отклонённые
  getCancelled(unionId?: string): Event[] {
    let result = this.events.filter(e => e.status === 'cancelled');
    if (unionId) result = result.filter(e => e.unionId === unionId);
    return result;
  }

  // Сохранить в AsyncStorage
  private async save(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.events));
    } catch (e) {
      console.log('Ошибка сохранения:', e);
    }
  }

  // Уведомить подписчиков
  private notify(): void {
    const copy = [...this.events];
    this.listeners.forEach(l => l(copy));
  }
}

// Экспортируем один экземпляр
export const eventsStore = new EventsStore();