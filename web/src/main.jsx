import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'
import './styles/catalog.css'
import './styles/builder.css'
import './styles/guide.css'
import './styles/player.css'
import './styles/opener.css'
import './styles/hover.css'
import './styles/traits.css'
import './styles/expand.css'
import './styles/learn.css'
import './styles/editor.css'

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <App />
    </StrictMode>
)
