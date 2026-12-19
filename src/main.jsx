import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ResetPassword from './ResetPassword.jsx'
import { AuthProvider } from './AuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {new URLSearchParams(window.location.search).has('reset-password') ? <ResetPassword /> : <AuthProvider><App /></AuthProvider>}
  </StrictMode>,
)
