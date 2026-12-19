import { createClient } from '@supabase/supabase-js'

// These are public client credentials, not database passwords or server secrets.
const projectUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = createClient(projectUrl, publishableKey)
