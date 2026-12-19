import { supabase } from './supabase'

const columns = 'id,owner_id,cents,category,expense_date,created_at'

export function mapExpense(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    cents: Number(row.cents),
    category: row.category,
    day: row.expense_date,
    time: new Date(row.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
  }
}

export async function readExpenses(ownerId, day, signal) {
  const rows = []
  const pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('expenses').select(columns)
      .eq('owner_id', ownerId).eq('expense_date', day)
      .order('created_at').order('id').range(offset, offset + pageSize - 1).abortSignal(signal)
    if (error) throw error
    rows.push(...data.map(mapExpense))
    if (data.length < pageSize) return rows
  }
}

export async function insertExpense({ id, cents, category, day }) {
  // owner_id and created_at are supplied by the database, under the user's RLS policy.
  const { data, error } = await supabase.from('expenses')
    .insert({ id, cents, category, expense_date: day }).select(columns).single()
  if (error) throw error
  return mapExpense(data)
}

export async function removeExpense(ownerId, id) {
  const { error } = await supabase.from('expenses').delete().eq('id', id).eq('owner_id', ownerId)
  if (error) throw error
}

export function expenseError(error) {
  if (error?.code === '42501' || error?.code === 'PGRST301' || error?.code === 'PGRST303') return '登录已失效或没有操作权限，请重新登录后再试。'
  return '暂时无法连接云端，请检查网络并同步核对记录后重试。'
}
