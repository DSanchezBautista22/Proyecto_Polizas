// frontend/src/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { ValidationProvider } from './ValidationContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ValidationProvider>
      <App />
    </ValidationProvider>
  </React.StrictMode>,
)