import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import './Account.css'

export default function ResetPassword() {
  const [verified, setVerified] = useState(false)
  const [link, setLink] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const working = useRef(false)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setVerified(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (working.current) return
    setError('')
    if (verified && password !== confirmation) {
      setError('两次输入的密码不一致。')
      return
    }
    working.current = true
    setBusy(true)
    try {
      if (!verified) {
        let url
        try { url = new URL(link.trim()) } catch { throw new Error('请粘贴重置邮件中按钮的完整链接。') }
        const expectedOrigin = new URL(supabase.supabaseUrl).origin
        if (url.origin !== expectedOrigin || url.pathname !== '/auth/v1/verify' || url.searchParams.get('type') !== 'recovery' || !url.searchParams.get('token')) {
          throw new Error('请使用此 Spendary 项目发送的密码重置链接。')
        }
        const { error: recoveryError } = await supabase.auth.verifyOtp({ token_hash: url.searchParams.get('token'), type: 'recovery' })
        if (recoveryError) throw new Error('重置链接已失效或已被使用，请重新申请邮件。')
        setLink('')
        setVerified(true)
      } else {
        const { error: updateError } = await supabase.auth.updateUser({ password })
        if (updateError) {
          if (updateError.code === 'same_password') throw new Error('新密码需要与原密码不同。')
          if (updateError.code === 'weak_password') throw new Error('密码强度不足，请增加长度并组合大小写字母、数字和符号。')
          throw new Error('密码更新失败，请稍后重试；如会话过期，请重新申请重置邮件。')
        }
        setPassword('')
        setConfirmation('')
        setDone(true)
      }
    } catch (failure) {
      setError(failure.message || '暂时无法连接，请稍后再试。')
    } finally {
      working.current = false
      setBusy(false)
    }
  }

  return <main className="reset-page account-dialog"><p className="eyebrow">SPENDARY · YOUR LITTLE CORNER</p><h1 style={{fontSize:26}}>重置密码</h1>{done ? <><p className="auth-success" role="status">密码已更新。</p><a className="reset-back" href={import.meta.env.BASE_URL}>返回 Spendary</a></> : <><p className="account-note">{verified ? '已验证邮箱，请设置新的密码。' : '在重置邮件的按钮上复制链接，粘贴到下方验证。链接仅发送给此项目的 Supabase 验证服务。'}</p><form onSubmit={submit}>{!verified ? <><label htmlFor="recovery-link">密码重置邮件链接</label><input id="recovery-link" type="password" autoComplete="off" required value={link} onChange={(event) => setLink(event.target.value)} disabled={busy}/></> : <><label htmlFor="new-password">新密码</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy}/><label htmlFor="repeat-password">再次输入新密码</label><input id="repeat-password" type="password" autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={busy}/></>}{error && <p className="auth-error" role="alert">{error}</p>}<button className="add-button auth-submit" disabled={busy}>{busy ? '请稍候…' : verified ? '保存新密码' : '验证重置链接'}</button></form><a className="reset-back" href={import.meta.env.BASE_URL}>返回 Spendary</a></>}</main>
}
