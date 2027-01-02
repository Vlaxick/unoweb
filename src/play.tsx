import { createRoot } from 'react-dom/client'
import { Game } from './Game'
import { boot } from './store'

boot()
createRoot(document.getElementById('root')!).render(<Game />)
