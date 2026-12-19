import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  let validUrl = false
  try { validUrl = new URL(env.VITE_SUPABASE_URL).protocol === 'https:' } catch { /* Report without logging credentials. */ }
  if (!validUrl || !env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Set VITE_SUPABASE_URL and a public VITE_SUPABASE_PUBLISHABLE_KEY before starting or building Spendary.')
  }
  return {
    base: '/spendary5/',
    plugins: [react()],
  }
})
