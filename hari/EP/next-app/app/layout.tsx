import './globals.css'
import * as React from 'react'

export const metadata = {
  title: 'Editable HTML Poster'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="app-header">
            <div className="brand"> 
              <div className="brand-logo">EHP</div>
              <div className="brand-text">Editable HTML Poster</div>
            </div>
            <nav className="header-actions">
              <button className="ghost">Docs</button>
              <button className="ghost">Help</button>
            </nav>
          </header>
          <main className="main-area">{children}</main>
        </div>
      </body>
    </html>
  )
}
