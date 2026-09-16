'use client'

import axios from 'axios'
import { useCallback, useEffect, useRef, useState } from 'react'
import { LSAVR_DEVICE_ID } from '@/_lib/constants'
import { getApiConfig } from '@/_lib/utils/api'
import isUrl from '@/_lib/utils/isUrl'
import type Link from '@/_types/Link'

export function useLinks() {
  const [links, setLinks] = useState<Link[]>([])
  const [deviceId, setDeviceId] = useState<string>('')
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const isActionLoadingRef = useRef(false)

  useEffect(() => {
    let isMounted = true

    if (typeof window !== 'undefined') {
      const storedId = localStorage.getItem(LSAVR_DEVICE_ID)
      if (storedId && isMounted) {
        setDeviceId(storedId)
      }
    }

    ;(async () => {
      try {
        const response = await axios.get('/api/link/all', getApiConfig())
        if (!isMounted) return
        const { links: fetchedLinks, deviceId: assignedDeviceId } =
          response.data
        setLinks(fetchedLinks)
        if (assignedDeviceId) {
          localStorage.setItem(LSAVR_DEVICE_ID, assignedDeviceId)
          setDeviceId(assignedDeviceId)
        }
      } catch (error) {
        if (!isMounted) return
        console.error('Failed to fetch links:', error)
        alert('Failed to fetch links. Please refresh the page.')
      } finally {
        if (isMounted) {
          setIsInitialLoading(false)
        }
      }
    })()

    return () => {
      isMounted = false
    }
  }, [])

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
      const config = getApiConfig()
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
      let errorMessage = 'Failed to save link. Please try again.'
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        errorMessage = error.response.data.error
      } else if (error instanceof Error && error.message) {
        errorMessage = error.message
      }
      alert(errorMessage)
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
          ...getApiConfig(),
          data: linkToDelete,
        })
        setLinks((prev) => prev.filter((item) => item.id !== linkToDelete.id))
        return true
      } catch (error) {
        console.error('Failed to delete link:', error)
        alert('Failed to delete link. Please try again.')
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
    isInitialLoading,
    isActionLoading,
    saveLink,
    deleteLink,
  }
}
