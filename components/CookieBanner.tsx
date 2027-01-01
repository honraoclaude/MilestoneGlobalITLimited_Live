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
    <div role="region" aria-label="Cookie notice" className="fixed inset-x-0 bottom-0 z-[200] bg-mason font-body text-white">
      <div className="mx-auto flex max-w-[88rem] flex-wrap items-center gap-x-8 gap-y-2 px-5 py-4 lg:px-16">
        <p className="min-w-[15rem] flex-1">
          Only the cookies this site needs to work. No tracking, no adverts.{' '}
          <a href="/privacy-policy" className="font-bold underline underline-offset-4">Privacy policy</a>
        </p>
        <div className="flex gap-2">
          <button onClick={decline} className="min-h-[2.75rem] px-4 font-bold underline underline-offset-4">Decline</button>
          <button onClick={accept} className="min-h-[2.75rem] bg-white px-6 font-bold text-mason">Accept</button>
        </div>
      </div>
    </div>
  )
}
