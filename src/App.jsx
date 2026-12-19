import { useEffect, useRef, useState } from 'react'
import './App.css'
import Account from './Account'
import { useAuth } from './useAuth'
import { useExpenses } from './useExpenses'
import { expenseError } from './lib/expenses'

const categories = [
  { id: 'food', name: '餐饮', color: '#DE8E79', icon: '◡' },
  { id: 'travel', name: '出行', color: '#A1AD8B', icon: '↗' },
  { id: 'shopping', name: '购物', color: '#E8BC69', icon: '◇' },
  { id: 'other', name: '其他', color: '#B5A5BB', icon: '···' },
]
const money = (cents) => (cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dayKey = (date) => date.toLocaleDateString('sv-SE')
const extraCategories = {
  entertainment: { name: '娱乐', color: '#B5A5BB', icon: '♪' },
  life: { name: '生活', color: '#A1AD8B', icon: '✳' },
}
const categoryFor = (id) => categories.find((item) => item.id === id) || extraCategories[id] || categories[3]

function Diary({ user, ready, day }) {
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('food')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const inputRef = useRef(null)
  const dialogRef = useRef(null)
  const { records: expenses, loading, busy, error: syncError, refresh, add, remove } = useExpenses(user?.id, day)
  const today = expenses.filter((expense) => expense.day === day)
  const total = today.reduce((sum, expense) => sum + expense.cents, 0)
  const selectedCategory = categoryFor(selected?.category)
  const disabled = !ready || !user || loading || busy || Boolean(syncError)

  async function addExpense(event) {
    event.preventDefault()
    if (disabled) return
    const value = amount.trim()
    if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) <= 0 || Number(value) > 999999.99) {
      setError('请输入 0.01 至 999,999.99 之间的金额，最多两位小数。')
      inputRef.current.focus()
      return
    }
    try {
      const cents = Math.round(Number(value) * 100)
      const saved = await add({ cents, category, day: dayKey(new Date()) })
      if (!saved) return
      setAmount('')
      setError('')
      setNotice(`已保存到云端：${categoryFor(category).name} ¥${money(cents)}`)
    } catch (failure) {
      setNotice('')
      setError(expenseError(failure))
    }
  }

  function openExpense(expense) {
    setDeleteError('')
    setSelected(expense)
    dialogRef.current.showModal()
  }

  async function deleteExpense() {
    if (busy || !selected) return
    setDeleteError('')
    try {
      if (!await remove(selected.id)) return
      setNotice('已从云端删除这笔消费')
      dialogRef.current.close()
      setSelected(null)
    } catch (failure) {
      setDeleteError(expenseError(failure))
    }
  }

  return (
    <>
      <main>
        <section className="intro" aria-labelledby="page-title">
          <div><p className="eyebrow">A LITTLE DIARY OF EVERYDAY LIFE</p><h1 id="page-title">每一笔，都是生活的一点<span>。</span></h1><p className="intro-copy">不用记得所有小事，让圆点替你收藏。</p></div>
          <div className="date-stamp"><span className="date-label">TODAY / 今天</span><time dateTime={day}>{new Date(`${day}T12:00:00`).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}<span>{new Date(`${day}T12:00:00`).toLocaleDateString('zh-CN', { weekday: 'long' })}</span></time></div>
        </section>

        <div className={`sync-banner ${syncError ? 'sync-error' : ''}`} role="status"><span>{!ready ? '正在读取账号…' : !user ? '登录后，查看并记录属于你的消费。' : loading ? '正在同步今日消费…' : syncError || '消费已连接云端 · 各浏览器登录同一账号即可读取'}</span>{user && <button onClick={refresh} disabled={loading || busy}>{loading ? '同步中…' : '同步记录'}</button>}</div>
        <div className="workspace">
          <section className="map-card" aria-labelledby="map-title">
            <div className="card-top"><div><p className="eyebrow">YOUR DAILY LANDSCAPE</p><h2 id="map-title">今日消费地图</h2></div><span className="pill"><span />{today.length} 个生活片刻</span></div>
            <div className="map-canvas">
              <div className="map-rings" aria-hidden="true" />
              {today.length === 0 ? <div className="empty-map"><div className="empty-seed" aria-hidden="true"><span>＋</span></div><h3>{!ready || loading ? '正在打开今天的日记…' : !user ? '登录，打开你的消费日记' : syncError ? '暂时无法读取记录' : '今天的故事，还没落笔'}</h3><p>{!user ? '使用右上角的账号入口登录。' : syncError ? '请点击「同步记录」重试。' : loading ? '正在从云端读取你的生活片刻。' : <>记下第一笔消费，<br />让今天的生活慢慢成形。</>}</p></div> : <div className="dot-cluster">{today.map((expense) => {
                const item = categoryFor(expense.category)
                const size = Math.min(84, 44 + Math.sqrt(expense.cents / 100) * 3)
                return <button key={expense.id} className="expense-dot" style={{ '--dot-color': item.color, '--dot-size': `${size}px` }} onClick={() => openExpense(expense)} aria-label={`${item.name}，¥${money(expense.cents)}，${expense.time}，查看详情`}><span>{item.icon}</span></button>
              })}</div>}
            </div>
            <div className="map-caption"><span>{today.length ? '轻触圆点，重温一个小片刻' : '一笔消费，一颗圆点'}</span><span>大小随金额 · 颜色随分类</span></div>
            <div className="legend">{categories.map((item) => <span key={item.id}><i style={{ background: item.color }} />{item.name}</span>)}</div>
          </section>

          <aside className="entry-column">
            <section className="total-card" aria-label="今日消费汇总"><div className="total-label"><span>今日一共花了</span><span aria-hidden="true">↗</span></div><p className="total-amount"><span>¥</span>{(loading || syncError) && today.length === 0 ? '—' : money(total)}</p><div className="total-bottom"><span>{today.length} 笔消费</span><span>认真生活，慢慢记录</span></div></section>
            <section className="entry-card" aria-labelledby="entry-title"><p className="eyebrow">MAKE A LITTLE MARK</p><h2 id="entry-title">记下这一笔</h2><form onSubmit={addExpense} noValidate><label className="field-label" htmlFor="amount">消费金额</label><div className={`amount-field ${error ? 'invalid' : ''}`}><span aria-hidden="true">¥</span><input ref={inputRef} id="amount" disabled={disabled} inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount} onChange={(event) => { setAmount(event.target.value); setError(''); setNotice('') }} aria-invalid={Boolean(error)} aria-describedby={error ? 'amount-error' : undefined} /></div>{error && <p className="error" id="amount-error">{error}</p>}<fieldset disabled={disabled}><legend className="field-label">属于哪一种日常？</legend><div className="category-grid">{categories.map((item) => <label key={item.id} className={`category-option ${category === item.id ? 'is-selected' : ''}`} style={{ '--category-color': item.color }}><input type="radio" name="category" value={item.id} checked={category === item.id} onChange={() => setCategory(item.id)} /><span className="category-icon" aria-hidden="true">{item.icon}</span><span>{item.name}</span></label>)}</div></fieldset><button className="add-button" type="submit" disabled={disabled}><span aria-hidden="true">＋</span>{busy ? '保存中…' : '添加消费'}<span aria-hidden="true">↗</span></button><p className="entry-hint">小小一笔，也值得被记住。</p></form></section>
          </aside>

          <section className="journal" aria-labelledby="journal-title"><div className="journal-heading"><div><span className="eyebrow">THE LITTLE DETAILS</span><h2 id="journal-title">今日明细</h2></div><span className="journal-count">共 {today.length} 笔</span></div>{today.length === 0 ? <div className="empty-journal"><span aria-hidden="true">↳</span><p>{loading ? '正在读取…' : syncError ? '读取失败，请重试同步。' : !user ? '登录后显示你的消费明细。' : '这里会留下你今天的小小足迹。'}</p></div> : <ul className="expense-list">{[...today].reverse().map((expense) => {
            const item = categoryFor(expense.category)
            return <li key={expense.id}><button className="expense-row" onClick={() => openExpense(expense)} aria-label={`查看${item.name}消费 ¥${money(expense.cents)}`}><span className="row-icon" style={{ background: `${item.color}33`, color: '#5A493B' }} aria-hidden="true">{item.icon}</span><span className="row-description"><strong>{item.name}</strong><span>{expense.time}</span></span><strong className="row-amount">¥{money(expense.cents)}</strong><span className="row-arrow" aria-hidden="true">↗</span></button></li>
          })}</ul>}</section>
        </div>
        <p className="status" role="status">{notice}</p>
      </main>
      <footer><span>Spendary <span aria-hidden="true">✳</span> 一点一滴，都是日常</span><span>消费按账号保存到云端 · 登录后同步</span></footer>
      <dialog ref={dialogRef} className="detail-dialog" onClick={(event) => { if (event.target === event.currentTarget && !busy) event.currentTarget.close() }} onCancel={(event) => { if (busy) event.preventDefault() }} onClose={() => setSelected(null)} aria-labelledby="detail-title">{selected && <><div className="detail-top"><span className="eyebrow">A LITTLE MOMENT</span><button className="close-button" aria-label="关闭详情" disabled={busy} onClick={() => dialogRef.current.close()}>×</button></div><span className="detail-dot" style={{ background: selectedCategory.color }} aria-hidden="true">{selectedCategory.icon}</span><h2 id="detail-title">{selectedCategory.name}</h2><p className="detail-amount">¥{money(selected.cents)}</p><p className="detail-time">{selected.day} · {selected.time}</p><p className="auth-error" role="alert">{deleteError}</p><button className="delete-button" disabled={busy} onClick={deleteExpense}>{busy ? '删除中…' : '删除这笔消费'}</button></>}</dialog>
    </>
  )
}

function App() {
  const [hasLegacyRecords] = useState(() => {
    try {
      const legacy = JSON.parse(localStorage.getItem('spendary.expenses.v1') || '[]')
      return Array.isArray(legacy) && legacy.length > 0
    } catch { return false }
  })
  const { user, ready } = useAuth()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])
  const day = dayKey(now)
  return <div className="app-shell"><header className="site-header"><a className="brand" href="#" aria-label="Spendary 首页"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>Spendary<span className="brand-period">.</span></a><span className="header-note">把日常，记成风景</span><Account /></header>{hasLegacyRecords && <p className="legacy-note">此浏览器的旧版消费仍保留在本地，尚未导入云端账号。</p>}<Diary key={`${user?.id || 'guest'}:${day}`} user={user} ready={ready} day={day} /></div>
}

export default App
