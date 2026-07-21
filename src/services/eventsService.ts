export interface Event {
  id: string;
  unionId: string;
  unionName: string;
  unionColor: string;
  title: string;
  type: 'rehearsal' | 'lesson' | 'meeting' | 'concert' | 'contest' | 'custom';
  customDescription?: string;
  startDate: string;
  endDate: string;
  level: string;
  format: string;
  timeOfDay: string;
  location: string;
  expectedParticipants: number;
  actualParticipants?: number;
  audience: 'members_only' | 'all_students';
  status: 'planned' | 'completed' | 'cancelled' | 'confirmed';
  confirmedAt?: string;
  parentEventId?: string;
  parentEventTitle?: string;
  budgetPlanned?: number;
  budgetSpent?: number;
}

export const MOCK_EVENTS: Event[] = [
  {
    id: '1',
    unionId: '1',
    unionName: 'Театральная студия "Маска"',
    unionColor: '#E74C3C',
    title: 'Репетиция спектакля',
    type: 'rehearsal',
    startDate: '2026-07-10',
    endDate: '2026-07-10',
    level: 'Внутренний',
    format: 'Очно',
    timeOfDay: '16:00 - 18:00',
    location: 'Актовый зал',
    expectedParticipants: 15,
    audience: 'members_only',
    status: 'planned',
  },
  {
    id: '2',
    unionId: '1',
    unionName: 'Театральная студия "Маска"',
    unionColor: '#E74C3C',
    title: 'Премьера спектакля',
    type: 'concert',
    startDate: '2026-07-14',
    endDate: '2026-07-14',
    level: 'Региональный',
    format: 'Очно',
    timeOfDay: '18:00 - 20:00',
    location: 'ДК им. Ленина',
    expectedParticipants: 25,
    audience: 'all_students',
    status: 'planned',
    budgetPlanned: 50000,
    budgetSpent: 48500,
  },
  {
    id: '3',
    unionId: '2',
    unionName: 'Хор "Гармония"',
    unionColor: '#3498DB',
    title: 'Конкурс хоров',
    type: 'contest',
    startDate: '2026-07-12',
    endDate: '2026-07-12',
    level: 'Городской',
    format: 'Очно',
    timeOfDay: '10:00 - 14:00',
    location: 'Концертный зал',
    expectedParticipants: 30,
    audience: 'all_students',
    status: 'planned',
  },
  {
    id: '4',
    unionId: '1',
    unionName: 'Театральная студия "Маска"',
    unionColor: '#E74C3C',
    title: 'Репетиция',
    type: 'rehearsal',
    startDate: '2026-07-08',
    endDate: '2026-07-08',
    level: 'Внутренний',
    format: 'Очно',
    timeOfDay: '14:00 - 16:00',
    location: 'Актовый зал',
    expectedParticipants: 15,
    actualParticipants: 12,
    audience: 'members_only',
    status: 'confirmed',
    confirmedAt: '2026-07-08T16:30:00',
  },
  {
    id: '5',
    unionId: '1',
    unionName: 'Театральная студия "Маска"',
    unionColor: '#E74C3C',
    title: 'Занятие по сценречи',
    type: 'lesson',
    startDate: '2026-07-09',
    endDate: '2026-07-09',
    level: 'Внутренний',
    format: 'Очно',
    timeOfDay: '10:00 - 12:00',
    location: 'Ауд. 305',
    expectedParticipants: 10,
    audience: 'members_only',
    status: 'completed',
  },
];

export function getAllEvents(): Event[] {
  return MOCK_EVENTS;
}

export function getUnionEvents(unionId: string): Event[] {
  return MOCK_EVENTS.filter(e => e.unionId === unionId);
}

export function getMarkedDates(events: Event[]) {
  const marked: Record<string, any> = {};
  const MAX_DOTS = 5;

  events.forEach(event => {
    const start = new Date(event.startDate);
    const end = new Date(event.endDate);

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      if (!marked[dateStr]) {
        marked[dateStr] = { marked: true, dots: [] };
      }
      if (marked[dateStr].dots.length < MAX_DOTS) {
        marked[dateStr].dots.push({ key: event.id, color: event.unionColor });
      }
    }
  });

  return marked;
}

export function getPendingConfirmations(events: Event[], unionId: string): Event[] {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const currentTime = now.getHours() * 60 + now.getMinutes();
  return events.filter(e => {
    if (e.unionId !== unionId) return false;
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
}

export function getConfirmedEvents(events: Event[], unionId: string): Event[] {
  return events.filter(e => e.unionId === unionId && e.status === 'confirmed');
}