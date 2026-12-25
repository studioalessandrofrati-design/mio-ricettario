import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://' + 'dtalpzkaugbrlmjyuqbe' + '.supabase.co';
const supabaseKey = 'sb_publishable_z5yl6tCYb-8KtbpjjiWjKg_XZQ6Edk3';

export const supabase = createClient(supabaseUrl, supabaseKey);
