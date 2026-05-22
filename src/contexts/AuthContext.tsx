"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase";

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string;
  phone?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  signOut: async () => {},
});

async function fetchProfile(userId: string): Promise<{ display_name?: string; phone?: string }> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("display_name,phone")
      .eq("id", userId)
      .single();
    return data ?? {};
  } catch {
    return {};
  }
}

function sessionToAuthUser(
  session: { user: { id: string; email?: string } } | null,
  profile?: { display_name?: string; phone?: string }
): AuthUser | null {
  if (!session?.user) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    displayName: profile?.display_name ?? undefined,
    phone: profile?.phone ?? undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const profile = await fetchProfile(session.user.id);
        setUser(sessionToAuthUser(session, profile));
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    // Auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        const profile = await fetchProfile(session.user.id);
        setUser(sessionToAuthUser(session, profile));
      } else if (event === "SIGNED_OUT") {
        setUser(null);
      } else if (event === "USER_UPDATED" && session?.user) {
        const profile = await fetchProfile(session.user.id);
        setUser(sessionToAuthUser(session, profile));
      } else if (event === "PASSWORD_RECOVERY") {
        // Keep user as-is; handled by reset-password page
      } else if (!session) {
        setUser(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
