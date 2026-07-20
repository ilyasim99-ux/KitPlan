import { supabase } from './supabase';

export const api = {
  // Авторизация
  login: async (name: string, password: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('name', name)
      .eq('password', password)
      .single();

    if (error || !data) throw new Error('Неверный логин или пароль');

    const user = {
      id: String(data.id),
      name: data.name,
      color: data.color,
      role: data.role,
    };

    // Генерируем простой токен (в продакшене использовать Supabase Auth)
    const token = 'token_' + user.id + '_' + user.role;

    return { token, user };
  },

  // Мероприятия
  getEvents: async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('start_date', { ascending: false });

    if (error) throw error;
    return (data || []).map(formatEvent);
  },

  createEvent: async (event: any) => {
    const { data, error } = await supabase
      .from('events')
      .insert(formatEventToDB(event))
      .select()
      .single();

    if (error) throw error;
    return formatEvent(data);
  },

  updateEvent: async (id: string, updates: any) => {
    const { data, error } = await supabase
      .from('events')
      .update(formatEventToDB(updates))
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return formatEvent(data);
  },

  deleteEvent: async (id: string) => {
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  confirmEvent: async (id: string, actualParticipants: number) => {
    const { data, error } = await supabase
      .from('events')
      .update({
        status: 'confirmed',
        actual_participants: actualParticipants,
        confirmed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return formatEvent(data);
  },

  cancelEvent: async (id: string) => {
    const { data, error } = await supabase
      .from('events')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return formatEvent(data);
  },

  setToken: async (token: string) => {},
  clearToken: async () => {},
};

function formatEvent(row: any) {
  return {
    id: String(row.id),
    unionId: String(row.union_id),
    unionName: row.union_name,
    unionColor: row.union_color,
    title: row.title,
    type: row.type,
    customDescription: row.custom_description,
    startDate: row.start_date,
    endDate: row.end_date,
    level: row.level,
    format: row.format,
    timeOfDay: row.time_of_day,
    location: row.location,
    expectedParticipants: row.expected_participants,
    actualParticipants: row.actual_participants,
    audience: row.audience,
    status: row.status,
    confirmedAt: row.confirmed_at,
    parentEventId: row.parent_event_id ? String(row.parent_event_id) : undefined,
    parentEventTitle: row.parent_event_title,
    budgetPlanned: row.budget_planned ? Number(row.budget_planned) : undefined,
    budgetSpent: row.budget_spent ? Number(row.budget_spent) : undefined,
  };
}

function formatEventToDB(event: any): any {
  const db: any = {};
  if (event.title !== undefined) db.title = event.title;
  if (event.type !== undefined) db.type = event.type;
  if (event.customDescription !== undefined) db.custom_description = event.customDescription;
  if (event.startDate !== undefined) db.start_date = event.startDate;
  if (event.endDate !== undefined) db.end_date = event.endDate;
  if (event.level !== undefined) db.level = event.level;
  if (event.format !== undefined) db.format = event.format;
  if (event.timeOfDay !== undefined) db.time_of_day = event.timeOfDay;
  if (event.location !== undefined) db.location = event.location;
  if (event.expectedParticipants !== undefined) db.expected_participants = event.expectedParticipants;
  if (event.actualParticipants !== undefined) db.actual_participants = event.actualParticipants;
  if (event.audience !== undefined) db.audience = event.audience;
  if (event.status !== undefined) db.status = event.status;
  if (event.confirmedAt !== undefined) db.confirmed_at = event.confirmedAt;
  if (event.parentEventId !== undefined) db.parent_event_id = parseInt(event.parentEventId) || null;
  if (event.parentEventTitle !== undefined) db.parent_event_title = event.parentEventTitle;
  if (event.budgetPlanned !== undefined) db.budget_planned = event.budgetPlanned;
  if (event.budgetSpent !== undefined) db.budget_spent = event.budgetSpent;
  if (event.unionId !== undefined) db.union_id = parseInt(event.unionId) || null;
  if (event.unionName !== undefined) db.union_name = event.unionName;
  if (event.unionColor !== undefined) db.union_color = event.unionColor;
  return db;
}