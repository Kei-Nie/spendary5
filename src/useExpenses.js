import { useCallback, useEffect, useRef, useState } from 'react'
import { expenseError, insertExpense, readExpenses, removeExpense } from './lib/expenses'

export function useExpenses(ownerId, day) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(Boolean(ownerId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(false)
  const mutating = useRef(false)
  const request = useRef(0)
  const controller = useRef(null)
  const pendingInsert = useRef(null)

  const refresh = useCallback(async () => {
    if (!ownerId || mutating.current) return
    const version = ++request.current
    controller.current?.abort()
    const nextController = new AbortController()
    controller.current = nextController
    setLoading(true)
    setError('')
    try {
      const rows = await readExpenses(ownerId, day, nextController.signal)
      if (mounted.current && request.current === version) setRecords(rows)
    } catch (failure) {
      if (mounted.current && request.current === version && !nextController.signal.aborted) setError(expenseError(failure))
    } finally {
      if (mounted.current && request.current === version) setLoading(false)
    }
  }, [ownerId, day])

  const cancelRequest = useCallback(() => {
    ++request.current
    controller.current?.abort()
  }, [])

  useEffect(() => {
    let cancelled = false
    mounted.current = true
    queueMicrotask(() => { if (!cancelled) refresh() })
    const onFocus = () => { refresh() }
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      mounted.current = false
      cancelRequest()
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh, cancelRequest])

  async function mutate(operation) {
    if (!ownerId) throw new Error('请先登录。')
    if (mutating.current) return null
    mutating.current = true
    ++request.current
    controller.current?.abort()
    setLoading(false)
    setBusy(true)
    setError('')
    try {
      return await operation()
    } finally {
      mutating.current = false
      if (mounted.current) setBusy(false)
    }
  }

  function add(values) {
    return mutate(async () => {
      const signature = JSON.stringify(values)
      if (pendingInsert.current?.signature !== signature) pendingInsert.current = { signature, id: crypto.randomUUID() }
      let row
      try {
        row = await insertExpense({ ...values, id: pendingInsert.current.id })
      } catch (failure) {
        // Reconcile a retry after an ambiguous network failure without requiring UPDATE/upsert rights.
        if (failure.code !== '23505') throw failure
        const rows = await readExpenses(ownerId, values.day, new AbortController().signal)
        row = rows.find((item) => item.id === pendingInsert.current.id && item.cents === values.cents && item.category === values.category)
        if (!row) throw failure
      }
      pendingInsert.current = null
      if (mounted.current) setRecords((previous) => [...previous.filter((item) => item.id !== row.id), row])
      return row
    })
  }

  function remove(id) {
    return mutate(async () => {
      await removeExpense(ownerId, id)
      if (mounted.current) setRecords((previous) => previous.filter((item) => item.id !== id))
      return true
    })
  }

  return { records, loading, busy, error, refresh, add, remove }
}
