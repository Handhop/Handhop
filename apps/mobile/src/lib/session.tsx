// Who is signed in, and are they a Client or a Specialist?
// The role comes from the database (profiles.role), never from the phone.

import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { loadSpecialist, NO_SPECIALIST, type SpecialistState } from '@/lib/specialist';
import { supabase } from '@/lib/supabase';

export type Role = 'client' | 'specialist' | 'admin';
export type Profile = { id: string; role: Role; fullName: string; phone: string | null };

type SessionValue = {
  session: Session | null;
  profile: Profile | null;
  /** For Specialists: have they signed up, and did an Admin say yes? Null for everyone else. */
  specialist: SpecialistState | null;
  /** Ask the server again (for example from the "Check again" button). */
  refreshSpecialist: () => Promise<void>;
  /** True while we still do not know if someone is signed in. */
  loading: boolean;
  sendCode: (phoneE164: string, role: 'client' | 'specialist') => Promise<string | null>;
  verifyCode: (phoneE164: string, code: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return { id: data.id, role: data.role as Role, fullName: data.full_name, phone: data.phone };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [specialist, setSpecialist] = useState<SpecialistState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function apply(next: Session | null) {
      if (!active) return;
      setSession(next);
      const nextProfile = next ? await loadProfile(next.user.id) : null;
      const nextSpecialist =
        next && nextProfile?.role === 'specialist' ? await loadSpecialist(next.user.id) : null;
      if (!active) return;
      setProfile(nextProfile);
      setSpecialist(nextSpecialist);
      setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      // Do not await Supabase calls inside this callback. Hand off to apply().
      setTimeout(() => apply(next), 0);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const sendCode = useCallback(async (phoneE164: string, role: 'client' | 'specialist') => {
    // The role is only used the first time this number signs up.
    const { error } = await supabase.auth.signInWithOtp({
      phone: phoneE164,
      options: { data: { role } },
    });
    return error ? error.message : null;
  }, []);

  const verifyCode = useCallback(async (phoneE164: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({ phone: phoneE164, token: code, type: 'sms' });
    return error ? error.message : null;
  }, []);

  const refreshSpecialist = useCallback(async () => {
    if (!session) return;
    setSpecialist(await loadSpecialist(session.user.id).catch(() => NO_SPECIALIST));
  }, [session]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ session, profile, specialist, refreshSpecialist, loading, sendCode, verifyCode, signOut }),
    [session, profile, specialist, refreshSpecialist, loading, sendCode, verifyCode, signOut],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
