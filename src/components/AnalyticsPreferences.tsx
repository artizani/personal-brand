'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  analyticsConfigured,
  analyticsConsentKey,
  applyAnalyticsConsent,
  readAnalyticsConsent,
  trackAnalyticsPageView,
  type AnalyticsConsent,
} from '@/lib/analytics'

export default function AnalyticsPreferences() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    if (!analyticsConfigured) return

    function restoreConsent() {
      const consent = readAnalyticsConsent()
      applyAnalyticsConsent(consent ?? 'denied')
      setOpen(consent === null)
    }

    function onStorage(event: StorageEvent) {
      if (event.key === analyticsConsentKey || event.key === null) restoreConsent()
    }

    restoreConsent()
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    trackAnalyticsPageView()
  }, [pathname])

  if (!analyticsConfigured) return null

  function choose(consent: AnalyticsConsent) {
    applyAnalyticsConsent(consent)
    setOpen(false)
    try {
      window.localStorage.setItem(analyticsConsentKey, consent)
    } catch {
      return
    }
  }

  return (
    <>
      <button
        type="button"
        className="footer-link"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        Analytics preferences
      </button>
      {open && (
        <section
          aria-label="Analytics preferences"
          className="fixed inset-x-4 bottom-4 z-50 rounded border border-black/15 bg-white p-4 text-black shadow-lg sm:left-auto sm:max-w-sm"
        >
          <p className="text-sm leading-6">
            Allow Google Analytics cookies to help us understand site visits and enquiries? You can
            change your choice in the footer.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded border border-black px-3 py-2 text-sm"
              onClick={() => choose('denied')}
            >
              Decline analytics
            </button>
            <button
              type="button"
              className="rounded border border-black px-3 py-2 text-sm"
              onClick={() => choose('granted')}
            >
              Allow analytics
            </button>
          </div>
        </section>
      )}
    </>
  )
}
