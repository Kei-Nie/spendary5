import { useEffect, useState } from 'react'
import { AuthContext } from './useAuth'
import { supabase } from './lib/supabase'


export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ user: null, ready: false, error: '' })
  useEffect(() => {
    let active = true
    let receivedEvent = false
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedEvent = true
      if (active) setAuth({ user: session?.user ?? null, ready: true, error: '' })
    })
    supabase.auth.getSession().then(({ data, error }) => {
      if (active && !receivedEvent) setAuth({ user: data.session?.user ?? null, ready: true, error: error ? '登录状态读取失败，请重新登录。' : '' })
    }).catch(() => {
      if (active && !receivedEvent) setAuth({ user: null, ready: true, error: '登录状态读取失败，请重新登录。' })
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}
