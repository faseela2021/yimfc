import { createServerFn } from '@tanstack/react-start';
import { queryOptions } from '@tanstack/react-query';
import { DEFAULT_CLUB_NAME } from './club-rules';
export const getClubSettings = createServerFn({ method: 'GET' }).handler(async () => {
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await supabase.from('club_settings').select('club_name,home_ground,big_ground,monthly_fee,friday_match_fee,tournament_fee,auto_sessions,session_start,session_end').eq('id', 1).single();
  if (error) throw new Error('Club settings could not be loaded. Please try again.');
  return data ?? { club_name: DEFAULT_CLUB_NAME, home_ground: 'Home ground, Malaz', big_ground: 'Big ground', monthly_fee: 5, friday_match_fee: 5, tournament_fee: 5, auto_sessions: true, session_start: '05:15:00', session_end: '06:45:00' };
});
export const clubSettingsQuery = () => queryOptions({ queryKey: ['club-settings'], queryFn: () => getClubSettings(), staleTime: 60_000 });
