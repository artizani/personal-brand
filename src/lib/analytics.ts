const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? ''

export const analyticsConfigured = /^G-[A-Z0-9]+$/.test(measurementId)
export const analyticsConsentKey = 'analytics-consent'

const campaignParameters = [
  'utm_id',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_source_platform',
]

export type AnalyticsConsent = 'granted' | 'denied'

declare global {
  interface Window {
    dataLayer?: IArguments[]
    gtag?: (...args: unknown[]) => void
    [key: `ga-disable-${string}`]: boolean | undefined
  }
}

let canTrack = false
let lastPagePath: string | undefined

export function readAnalyticsConsent(): AnalyticsConsent | null {
  try {
    const stored = window.localStorage.getItem(analyticsConsentKey)
    return stored === 'granted' || stored === 'denied' ? stored : null
  } catch {
    return null
  }
}

export function applyAnalyticsConsent(consent: AnalyticsConsent) {
  if (!analyticsConfigured) return

  const adsDenied = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  }
  canTrack = consent === 'granted'
  window[`ga-disable-${measurementId}`] = !canTrack

  if (!canTrack) {
    lastPagePath = undefined
    window.gtag?.('consent', 'update', { ...adsDenied, analytics_storage: 'denied' })
    for (const name of ['_ga', `_ga_${measurementId.slice(2)}`]) {
      document.cookie = `${name}=; Path=/; Max-Age=0`
      document.cookie = `${name}=; Domain=${window.location.hostname}; Path=/; Max-Age=0`
    }
    return
  }

  if (window.gtag) {
    window.gtag('consent', 'update', { ...adsDenied, analytics_storage: 'granted' })
    trackAnalyticsPageView()
    return
  }

  window.dataLayer = window.dataLayer || []
  window.gtag = function () {
    window.dataLayer?.push(arguments)
  }
  window.gtag('consent', 'default', { ...adsDenied, analytics_storage: 'denied' })
  window.gtag('consent', 'update', { ...adsDenied, analytics_storage: 'granted' })
  window.gtag('js', new Date())
  window.gtag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
  document.head.append(script)
  trackAnalyticsPageView()
}

export function trackAnalyticsPageView() {
  if (!canTrack) return

  const { origin, pathname, search } = window.location
  if (pathname === lastPagePath) return

  const campaign = new URLSearchParams(search)
  const pageLocation = new URL(origin + pathname)
  for (const name of campaignParameters) {
    const value = campaign.get(name)
    if (value) pageLocation.searchParams.set(name, value)
  }

  const pageReferrer = lastPagePath
    ? origin + lastPagePath
    : document.referrer.split(/[?#]/)[0]
  lastPagePath = pathname
  window.gtag?.('set', {
    page_location: pageLocation.href,
    page_referrer: pageReferrer,
  })
  window.gtag?.('event', 'page_view', { send_to: measurementId })
}

export function trackAnalyticsEvent(event: 'generate_lead' | 'booking_click') {
  if (!canTrack) return

  window.gtag?.('event', event, { send_to: measurementId })
}
