import { supabase } from './supabase';

export const api = {
  login: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Неверный логин или пароль' : error.message);
    if (!data.user) throw new Error('Неверный логин или пароль');

    const user = {
      id: data.user.id,
      name: data.user.user_metadata?.name || email,
      color: data.user.user_metadata?.color || '#4A90D9',
      role: data.user.user_metadata?.role || 'union',
    };
    return { token: data.session.access_token, user };
  },

  logout: async () => { await supabase.auth.signOut(); },

  getEvents: async () => {
    try {
      const { data, error } = await supabase.from('events').select('*').order('start_date', { ascending: false });
      if (error) throw error;
      if (!data) return [];
      if (!Array.isArray(data)) {
        console.log('getEvents: неожиданный формат данных:', data);
        return [];
      }
      return data.map(formatEvent);
    } catch (e) {
      console.log('Ошибка загрузки:', e);
      throw e;
    }
  },

  createEvent: async (event: any) => {
    const { data, error } = await supabase.from('events').insert(formatEventToDB(event)).select().single();
    if (error) throw error;
    return formatEvent(data);
  },

  updateEvent: async (id: string, updates: any) => {
    const { data, error } = await supabase.from('events').update(formatEventToDB(updates)).eq('id', id).select().single();
    if (error) throw error;
    return formatEvent(data);
  },

  deleteEvent: async (id: string) => { const { error } = await supabase.from('events').delete().eq('id', id); if (error) throw error; },

  confirmEvent: async (id: string, actualParticipants: number) => {
    const { data, error } = await supabase.from('events').update({ status: 'confirmed', actual_participants: actualParticipants, confirmed_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw error;
    return formatEvent(data);
  },

  cancelEvent: async (id: string) => {
    const { data, error } = await supabase.from('events').update({ status: 'cancelled' }).eq('id', id).select().single();
    if (error) throw error;
    return formatEvent(data);
  },
};

function formatEvent(row: any) {
  return {
    id: String(row.id),
    unionId: row.union_id,
    unionName: row.union_name,
    unionColor: row.union_color,
    title: row.title, type: row.type,
    customDescription: row.custom_description,
    startDate: row.start_date, endDate: row.end_date,
    level: row.level, format: row.format,
    timeOfDay: row.time_of_day, location: row.location,
    expectedParticipants: row.expected_participants,
    actualParticipants: row.actual_participants,
    audience: row.audience, status: row.status,
    confirmedAt: row.confirmed_at,
    parentEventId: row.parent_event_id ? String(row.parent_event_id) : undefined,
    parentEventTitle: row.parent_event_title,
    budgetPlanned: row.budget_planned ? Number(row.budget_planned) : undefined,
    budgetSpent: row.budget_spent ? Number(row.budget_spent) : undefined,
  };
}

function formatEventToDB(event: any): any {
  const db: any = {};
  if (event.title !== undefined) db.title = String(event.title || '').slice(0, 200);
  if (event.type !== undefined) db.type = event.type;
  if (event.customDescription !== undefined) db.custom_description = String(event.customDescription || '').slice(0, 500);
  if (event.startDate !== undefined) db.start_date = event.startDate;
  if (event.endDate !== undefined) db.end_date = event.endDate;
  if (event.level !== undefined) db.level = event.level;
  if (event.format !== undefined) db.format = event.format;
  if (event.timeOfDay !== undefined) db.time_of_day = event.timeOfDay;
  if (event.location !== undefined) db.location = String(event.location || '').slice(0, 100);
  if (event.expectedParticipants !== undefined) db.expected_participants = Math.min(parseInt(event.expectedParticipants) || 0, 999999);
  if (event.actualParticipants !== undefined) db.actual_participants = Math.min(parseInt(event.actualParticipants) || 0, 999999);
  if (event.audience !== undefined) db.audience = event.audience;
  if (event.status !== undefined) db.status = event.status;
  if (event.confirmedAt !== undefined) db.confirmed_at = event.confirmedAt;
  if (event.parentEventId !== undefined) db.parent_event_id = event.parentEventId;
  if (event.parentEventTitle !== undefined) db.parent_event_title = event.parentEventTitle;
  if (event.budgetPlanned !== undefined) db.budget_planned = Math.min(parseFloat(event.budgetPlanned) || 0, 999999999999);
  if (event.budgetSpent !== undefined) db.budget_spent = Math.min(parseFloat(event.budgetSpent) || 0, 999999999999);
  if (event.unionId !== undefined) db.union_id = event.unionId;
  if (event.unionName !== undefined) db.union_name = String(event.unionName || '');
  if (event.unionColor !== undefined) db.union_color = event.unionColor;
  return db;
}