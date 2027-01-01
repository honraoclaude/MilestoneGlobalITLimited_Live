'use client'

import { useState, useEffect } from 'react'

export default function CookieBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const choice = localStorage.getItem('mgil-cookie-consent')
    if (!choice) setVisible(true)
  }, [])

  function accept() {
    localStorage.setItem('mgil-cookie-consent', 'accepted')
    setVisible(false)
  }

  function decline() {
    localStorage.setItem('mgil-cookie-consent', 'declined')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div role="region" aria-label="Cookie notice" className="cookie">
      <p>Only the cookies this site needs to work. No tracking, no adverts. <a href="/privacy-policy">Privacy policy</a></p>
      <button onClick={decline} className="text-btn">Decline</button>
      <button onClick={accept} className="btn btn-small">Accept</button>
    </div>
  )
}
