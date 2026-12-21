import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, supabaseConfigured } from '../lib/supabaseClient'
import { AuthContext } from './AuthContext'
import { hasMembership, normalizeMemberships } from './roleUtils'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(supabaseConfigured)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [memberships, setMemberships] = useState([])
  const [membershipLoading, setMembershipLoading] = useState(false)
  const [membershipError, setMembershipError] = useState('')

  useEffect(() => {
    if (!supabaseConfigured) return undefined

    let mounted = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthLoading(false)
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) setProfileError(error.message)
      setSession(data.session)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id

  const refreshProfile = useCallback(async () => {
    if (!supabase || !userId) {
      setProfile(null)
      setMemberships([])
      setProfileLoading(false)
      setMembershipLoading(false)
      return null
    }

    setProfileLoading(true)
    setMembershipLoading(true)
    setProfileError('')
    setMembershipError('')
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      setProfileError(error.message)
      setProfile(null)
    } else if (!data) {
      setProfileError('Your profile is not available. Apply the database migration, then sign in again.')
      setProfile(null)
      setMemberships([])
    } else {
      setProfile(data)
      setProfileError('')

      const { data: roleRows, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)

      if (roleError) {
        if (roleError.code !== '42P01' && roleError.code !== 'PGRST205') {
          setMembershipError(roleError.message)
        }
        setMemberships(normalizeMemberships(null, data.role))
      } else {
        setMemberships(normalizeMemberships(roleRows, data.role))
      }
    }
    setProfileLoading(false)
    setMembershipLoading(false)
    return data
  }, [userId])

  useEffect(() => {
    if (authLoading) return
    let active = true
    Promise.resolve().then(() => { if (active) refreshProfile() })
    return () => { active = false }
  }, [authLoading, refreshProfile])

  const signUp = useCallback(async ({ email, password, fullName, requestedRole }) => {
    if (!supabase) throw new Error('Supabase is not configured. Check src/.env.local and restart Vite.')
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, requested_role: requestedRole } },
    })
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured. Check src/.env.local and restart Vite.')
    return supabase.auth.signInWithPassword({ email, password })
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) throw new Error('Supabase is not configured.')
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }, [])

  const resetPassword = useCallback(async ({ email, redirectTo }) => {
    if (!supabase) throw new Error('Supabase is not configured.')
    return supabase.auth.resetPasswordForEmail(email, { redirectTo })
  }, [])

  const updatePassword = useCallback(async (password) => {
    if (!supabase) throw new Error('Supabase is not configured.')
    return supabase.auth.updateUser({ password })
  }, [])

  const updateProfile = useCallback(async (fullName) => {
    if (!supabase || !userId) throw new Error('Sign in to update your profile.')
    const cleanName = fullName.trim()
    if (!cleanName) throw new Error('Full name is required.')
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: cleanName })
      .eq('id', userId)
      .select('id, full_name, email, role')
      .single()
    if (error) throw error
    setProfile(data)
    return data
  }, [userId])

  const value = useMemo(() => ({
    session,
    user: session?.user || null,
    profile,
    role: profile?.role || null,
    memberships,
    membershipLoading,
    membershipError,
    hasRole: (role) => hasMembership(memberships, role),
    authLoading,
    profileLoading,
    profileError,
    refreshProfile,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
  }), [session, profile, memberships, membershipLoading, membershipError, authLoading, profileLoading, profileError, refreshProfile, signUp, signIn, signOut, resetPassword, updatePassword, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
