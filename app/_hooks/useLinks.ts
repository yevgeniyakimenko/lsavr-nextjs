'use client'

import axios from 'axios'
import { useCallback, useEffect, useRef, useState } from 'react'
import { LSAVR_DEVICE_ID, LSAVR_NETWORK_HINT } from '@/_lib/constants'
import { getApiConfig, readStorage, writeStorage } from '@/_lib/utils/api'
import { getErrorMessage, getRateLimitMessage } from '@/_lib/utils/apiErrors'
import isUrl from '@/_lib/utils/isUrl'
import type Link from '@/_types/Link'

/** Loading again means refreshing, which helps only after the limit's wait */
function getLoadErrorMessage(error: unknown) {
  const limitMessage = getRateLimitMessage(error)
  return limitMessage
    ? `${limitMessage} To try again, refresh the page.`
    : 'Failed to fetch links. Please refresh the page.'
}

export function useLinks() {
  const [links, setLinks] = useState<Link[]>([])
  const [deviceId, setDeviceIdState] = useState<string>('')
  // Requests use the ID in memory, so they still work when storage does not
  const deviceIdRef = useRef('')
  const setDeviceId = useCallback((id: string) => {
    deviceIdRef.current = id
    setDeviceIdState(id)
  }, [])
  const [networkHint, setNetworkHint] = useState(false)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const isActionLoadingRef = useRef(false)
  // Bumped by each load; a slower, older load must not overwrite a newer one
  // (for example the first load finishing after pairing adopted an ID)
  const loadGenerationRef = useRef(0)

  // Loads the list of the given or stored device ID, and stores the ID the
  // server assigns when there is none
  const loadLinks = useCallback(
    async (deviceIdToLoad?: string) => {
      const generation = ++loadGenerationRef.current
      const response = await axios.get(
        '/api/link/all',
        getApiConfig(deviceIdToLoad),
      )
      if (generation !== loadGenerationRef.current) return
      const {
        links: fetchedLinks,
        deviceId: assignedDeviceId,
        networkHint: hasNetworkHint,
      } = response.data
      setLinks(fetchedLinks)
      if (assignedDeviceId) {
        writeStorage(LSAVR_DEVICE_ID, assignedDeviceId)
        setDeviceId(assignedDeviceId)
      }
      // Only a new browser gets the hint, so keep it for later visits
      if (hasNetworkHint) {
        writeStorage(LSAVR_NETWORK_HINT, '1')
        setNetworkHint(true)
      }
    },
    [setDeviceId],
  )

  useEffect(() => {
    let isMounted = true

    const storedId = readStorage(LSAVR_DEVICE_ID)
    if (storedId) setDeviceId(storedId)
    if (readStorage(LSAVR_NETWORK_HINT)) setNetworkHint(true)

    ;(async () => {
      try {
        await loadLinks()
      } catch (error) {
        if (!isMounted) return
        console.error('Failed to fetch links:', error)
        alert(getLoadErrorMessage(error))
      } finally {
        if (isMounted) {
          setIsInitialLoading(false)
        }
      }
    })()

    return () => {
      isMounted = false
      // Ignore the response of a load started by an unmounted instance
      loadGenerationRef.current++
    }
  }, [loadLinks, setDeviceId])

  const dismissNetworkHint = useCallback(() => {
    writeStorage(LSAVR_NETWORK_HINT, null)
    setNetworkHint(false)
  }, [])

  /** Switches this browser to a linked device's list, after pairing */
  const adoptDeviceId = useCallback(
    async (newDeviceId: string) => {
      writeStorage(LSAVR_DEVICE_ID, newDeviceId)
      setDeviceId(newDeviceId)
      dismissNetworkHint()
      try {
        // Passed explicitly, in case storage is unavailable
        await loadLinks(newDeviceId)
      } catch (error) {
        console.error('Failed to fetch links:', error)
        alert(getLoadErrorMessage(error))
      }
    },
    [loadLinks, dismissNetworkHint, setDeviceId],
  )

  const saveLink = useCallback(async (linkToSave: Link): Promise<boolean> => {
    if (isActionLoadingRef.current) return false
    isActionLoadingRef.current = true
    setIsActionLoading(true)

    const trimmedLink = linkToSave.link?.trim() ?? ''
    const trimmedDesc = linkToSave.description?.trim() ?? ''
    const payload: Link = {
      ...linkToSave,
      link: trimmedLink,
      description: trimmedDesc,
      isLink: isUrl(trimmedLink),
    }

    try {
      const config = getApiConfig(deviceIdRef.current || undefined)
      if (payload.id) {
        const response = await axios.put('/api/link', payload, config)
        const updatedLink: Link = response.data
        setLinks((prev) =>
          prev.map((item) => (item.id === payload.id ? updatedLink : item)),
        )
      } else {
        const response = await axios.post('/api/link', payload, config)
        const createdLink: Link = response.data
        setLinks((prev) => [createdLink, ...prev])
      }
      return true
    } catch (error) {
      console.error('Failed to save link:', error)
      const fallback =
        error instanceof Error && error.message
          ? error.message
          : 'Failed to save link. Please try again.'
      alert(getErrorMessage(error, fallback))
      return false
    } finally {
      isActionLoadingRef.current = false
      setIsActionLoading(false)
    }
  }, [])

  const deleteLink = useCallback(
    async (linkToDelete: Link): Promise<boolean> => {
      if (!linkToDelete?.id) {
        console.error('Failed to delete link: link id is required')
        return false
      }

      if (isActionLoadingRef.current) return false
      isActionLoadingRef.current = true
      setIsActionLoading(true)

      try {
        await axios.delete('/api/link', {
          ...getApiConfig(deviceIdRef.current || undefined),
          data: linkToDelete,
        })
        setLinks((prev) => prev.filter((item) => item.id !== linkToDelete.id))
        return true
      } catch (error) {
        console.error('Failed to delete link:', error)
        alert(
          getRateLimitMessage(error) ??
            'Failed to delete link. Please try again.',
        )
        return false
      } finally {
        isActionLoadingRef.current = false
        setIsActionLoading(false)
      }
    },
    [],
  )

  return {
    links,
    deviceId,
    networkHint,
    isInitialLoading,
    isActionLoading,
    saveLink,
    deleteLink,
    adoptDeviceId,
    dismissNetworkHint,
  }
}
