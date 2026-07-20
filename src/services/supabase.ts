import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://wgmhdvsdfheluyivrmhf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_U8T3kMHtlmHbnUMmHjMEbQ_sq9jAre6';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);