import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import './Account.css'

function authMessage(error) {
  const messages = {
    invalid_credentials: '邮箱或密码不正确，请重试。',
    email_not_confirmed: '请先在邮箱中确认账号，再回来登录。',
    user_already_exists: '此邮箱已注册，请切换到登录。',
    email_exists: '此邮箱已注册，请切换到登录。',
    signup_disabled: '当前项目暂未开放注册。',
    email_provider_disabled: '当前项目未启用邮箱登录。',
    over_email_send_rate_limit: '确认邮件发送过于频繁，请稍后再试。',
    over_request_rate_limit: '操作过于频繁，请稍后再试。',
    weak_password: '密码未达到项目要求，请使用更长且包含大小写字母、数字和符号的密码。',
    email_address_invalid: '请输入有效邮箱地址。',
    email_address_not_authorized: '当前邮件服务暂不支持向此邮箱发送确认邮件。',
  }
  return messages[error?.code] || '暂时无法完成操作，请检查网络后重试。'
}

export default function Account() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [headerMessage, setHeaderMessage] = useState('')
  const dialogRef = useRef(null)
  const busyRef = useRef(false)
  const confirmationRef = useRef(null)

  useEffect(() => {
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setReady(true)
        if (nextSession) dialogRef.current?.close()
      }
    })
    supabase.auth.getSession().then(({ error: sessionError }) => {
      if (active && sessionError) {
        setHeaderMessage('登录状态读取失败，请重新登录。')
        setReady(true)
      }
    }).catch(() => {
      if (active) {
        setHeaderMessage('登录状态读取失败，请重新登录。')
        setReady(true)
      }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  function clearPasswords() {
    setPassword('')
    setConfirmation('')
  }

  function openAccount() {
    setMode('login')
    setError('')
    setMessage('')
    setHeaderMessage('')
    clearPasswords()
    dialogRef.current.showModal()
  }

  function switchMode(nextMode) {
    if (busyRef.current) return
    setMode(nextMode)
    setError('')
    setMessage('')
    clearPasswords()
  }

  async function submit(event) {
    event.preventDefault()
    if (busyRef.current) return
    setError('')
    setMessage('')
    if (mode === 'signup' && password !== confirmation) {
      setError('两次输入的密码不一致，请重新输入。')
      confirmationRef.current?.focus()
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      const credentials = { email: email.trim(), password }
      const { data, error: authError } = mode === 'signup'
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials)
      if (authError) {
        setError(authMessage(authError))
        return
      }
      clearPasswords()
      if (data.session) {
        setSession(data.session)
        setHeaderMessage(mode === 'signup' ? '账号创建成功，已登录。' : '已登录。')
        dialogRef.current.close()
      } else if (mode === 'signup') {
        setMessage('请检查邮箱中的账号确认邮件；完成确认后，返回这里登录。若邮箱已注册，可直接尝试登录。')
        setMode('login')
      }
    } catch {
      setError('暂时无法连接，请检查网络后重试。')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function signOut() {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setHeaderMessage('')
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) {
        setHeaderMessage('退出失败，请检查网络后重试。')
        return
      }
      setSession(null)
      clearPasswords()
      setHeaderMessage('已退出登录。')
    } catch {
      setHeaderMessage('退出失败，请检查网络后重试。')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <div className="account-area">
      {session ? <><span className="account-email" title={session.user.email}>{session.user.email}</span><button className="account-button" disabled={busy} onClick={signOut}>{busy ? '正在退出…' : '退出登录'}</button></> : <button className="account-button" disabled={!ready} onClick={openAccount}>{ready ? '登录 / 创建账号' : '正在读取账号…'}</button>}
      <span className="account-status" role="status">{headerMessage}</span>
      <dialog className="account-dialog" ref={dialogRef} aria-labelledby="account-title" onCancel={(event) => { if (busyRef.current) event.preventDefault() }} onClose={clearPasswords} onClick={(event) => { if (event.target === event.currentTarget && !busyRef.current) event.currentTarget.close() }}>
        <div className="detail-top"><span className="eyebrow">YOUR LITTLE CORNER</span><button type="button" className="close-button" aria-label="关闭账号窗口" disabled={busy} onClick={() => dialogRef.current.close()}>×</button></div>
        <h2 id="account-title">{mode === 'signup' ? '给日常，一个名字' : '欢迎回来'}</h2>
        <div className="account-tabs" aria-label="账号操作"><button type="button" aria-pressed={mode === 'login'} disabled={busy} onClick={() => switchMode('login')}>登录</button><button type="button" aria-pressed={mode === 'signup'} disabled={busy} onClick={() => switchMode('signup')}>创建账号</button></div>
        <form onSubmit={submit}>
          <label htmlFor="account-email">邮箱</label><input id="account-email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} value={email} disabled={busy} onChange={(event) => { setEmail(event.target.value); setError('') }} />
          <label htmlFor="account-password">密码</label><input id="account-password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={mode === 'signup' ? 8 : undefined} value={password} disabled={busy} onChange={(event) => { setPassword(event.target.value); setError('') }} aria-describedby={mode === 'signup' ? 'password-hint' : undefined} />
          {mode === 'signup' && <><p className="password-hint" id="password-hint">至少 8 位，建议组合字母、数字和符号。</p><label htmlFor="account-confirmation">再次输入密码</label><input ref={confirmationRef} id="account-confirmation" type="password" autoComplete="new-password" required value={confirmation} disabled={busy} onChange={(event) => { setConfirmation(event.target.value); setError('') }} aria-invalid={Boolean(error && password !== confirmation)} /></>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-success" role="status">{message}</p>}
          <button type="submit" className="add-button auth-submit" disabled={busy}>{busy ? '请稍候…' : mode === 'signup' ? '创建我的账号' : '登录 Spendary'}</button>
        </form>
        <p className="account-note">消费仍只保存在此浏览器，各账号共用，不会上传。</p>
      </dialog>
    </div>
  )
}
