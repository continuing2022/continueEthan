import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { PublishedNotesProvider } from './components/PublishedNotes'
import './config/fonts.css'
import './config/theme.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}><PublishedNotesProvider><App /></PublishedNotesProvider></BrowserRouter>,
)
