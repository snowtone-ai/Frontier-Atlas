import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { startPwa } from './pwa.ts'
import './motion.css'
import './styles.css'
import './instrument.css'

startPwa()
createRoot(document.getElementById('root')!).render(<App/>)
