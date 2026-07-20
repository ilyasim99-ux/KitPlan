import AsyncStorage from '@react-native-async-storage/async-storage';

// Для эмулятора Android используется 10.0.2.2 вместо localhost
// Для реального устройства — IP компьютера в локальной сети
// Для продакшена — URL сервера на Render
const BASE_URL = 'https://kitplan-server.up.railway.app';

async function getToken(): Promise<string | null> {
  return await AsyncStorage.getItem('auth_token');
}

async function request(path: string, options: RequestInit = {}) {
  const token = await getToken();
  const headers: any = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

export const api = {
  // Авторизация
  login: (name: string, password: string) =>
    request('/login', {
      method: 'POST',
      body: JSON.stringify({ name, password }),
    }),

  // Профили
  getProfiles: () => request('/profiles'),

  // Мероприятия
  getEvents: () => request('/events'),

  createEvent: (event: any) =>
    request('/events', {
      method: 'POST',
      body: JSON.stringify(event),
    }),

  updateEvent: (id: string, data: any) =>
    request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteEvent: (id: string) =>
    request(`/events/${id}`, { method: 'DELETE' }),

  confirmEvent: (id: string, actualParticipants: number) =>
    request(`/events/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ actualParticipants }),
    }),

  cancelEvent: (id: string) =>
    request(`/events/${id}/cancel`, { method: 'POST' }),

  // Сохранение токена
  setToken: async (token: string) => {
    await AsyncStorage.setItem('auth_token', token);
  },

  clearToken: async () => {
    await AsyncStorage.removeItem('auth_token');
  },
};