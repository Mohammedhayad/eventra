import { useCallback, useEffect, useState } from 'react'

const EVENT_ACCESS_PREFIXES = [
  'eventra:event-pin-access:',
  'eventra:event-access:',
]

export function useEventCodeSessionLifecycle() {
  useEffect(() => {
    const clearSessions = () => {
      for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
        const key = sessionStorage.key(index)
        if (EVENT_ACCESS_PREFIXES.some((prefix) => key?.startsWith(prefix))) {
          sessionStorage.removeItem(key)
        }
      }
    }
    const clearWhenHidden = () => {
      if (document.visibilityState === 'hidden') clearSessions()
    }

    document.addEventListener('visibilitychange', clearWhenHidden)
    window.addEventListener('pagehide', clearSessions)
    return () => {
      document.removeEventListener('visibilitychange', clearWhenHidden)
      window.removeEventListener('pagehide', clearSessions)
    }
  }, [])
}

function useEventCodeSession(eventId) {
  const storageKey = `eventra:event-pin-access:${eventId}`
  const [sessionState, setSessionState] = useState(() => ({
    storageKey,
    token: sessionStorage.getItem(storageKey) || '',
    lockReason: '',
  }))
  const isCurrentSession = sessionState.storageKey === storageKey
  const token = isCurrentSession
    ? sessionState.token
    : sessionStorage.getItem(storageKey) || ''
  const lockReason = isCurrentSession ? sessionState.lockReason : ''

  const lock = useCallback((reason = '') => {
    sessionStorage.removeItem(storageKey)
    setSessionState({ storageKey, token: '', lockReason: reason })
  }, [storageKey])

  const unlock = useCallback((eventPinToken) => {
    sessionStorage.setItem(storageKey, eventPinToken)
    setSessionState({ storageKey, token: eventPinToken, lockReason: '' })
  }, [storageKey])

  useEffect(() => {
    const lockWhenHidden = () => {
      if (document.visibilityState === 'hidden') {
        lock('Event PIN access was locked because the app was hidden.')
      }
    }
    const lockOnPageHide = () => {
      lock('Event PIN access was locked because the app was closed or hidden.')
    }

    document.addEventListener('visibilitychange', lockWhenHidden)
    window.addEventListener('pagehide', lockOnPageHide)
    return () => {
      document.removeEventListener('visibilitychange', lockWhenHidden)
      window.removeEventListener('pagehide', lockOnPageHide)
    }
  }, [lock])

  return {
    token,
    isUnlocked: Boolean(token),
    lock,
    unlock,
    lockReason,
  }
}

export default useEventCodeSession
