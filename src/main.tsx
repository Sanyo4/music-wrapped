import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/800.css'
import '@fontsource/nunito/900.css'
import './styles.css'
import App from './App'
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
