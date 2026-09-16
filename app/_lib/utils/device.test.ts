import React from 'react'
import ReactDOMServer from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  isAppleDevice,
  isIosOrIpad,
  useIsAppleDevice,
  useIsIos,
} from './device'

const USER_AGENTS = {
  IPHONE_SAFARI:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  MAC_SAFARI:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  ANDROID_CHROME:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  WINDOWS_CHROME:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  LINUX_CHROME:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  LINUX_GENERIC: 'Mozilla/5.0 (X11; Linux x86_64)',
} as const

interface MockNavigatorOptions {
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
  userAgentData?: { platform?: string }
}

function createMockNavigator(options: MockNavigatorOptions = {}): Navigator {
  return options as unknown as Navigator
}

describe('device hooks', () => {
  it('returns false in server/node environment without crashing', () => {
    // In node environment, window is undefined
    expect(isAppleDevice()).toBe(false)
    expect(isIosOrIpad()).toBe(false)
  })

  it('renders false during server-side rendering snapshot', () => {
    function AppleComponent() {
      return useIsAppleDevice() ? 'apple' : 'non-apple'
    }
    function IosComponent() {
      return useIsIos() ? 'ios' : 'non-ios'
    }
    expect(
      ReactDOMServer.renderToString(React.createElement(AppleComponent)),
    ).toBe('non-apple')
    expect(
      ReactDOMServer.renderToString(React.createElement(IosComponent)),
    ).toBe('non-ios')
  })

  it('identifies iPadOS when platform is iPadOS', () => {
    const mockNav = createMockNavigator({
      userAgent: '',
      platform: 'iPadOS',
    })
    expect(isIosOrIpad(mockNav)).toBe(true)
  })
})

describe('isAppleDevice', () => {
  it('identifies iPhone Safari user agent', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.IPHONE_SAFARI,
      platform: 'iPhone',
    })
    expect(isAppleDevice(mockNav)).toBe(true)
  })

  it('identifies iPadOS in desktop Safari mode', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.MAC_SAFARI,
      platform: 'MacIntel',
      maxTouchPoints: 5,
    })
    expect(isAppleDevice(mockNav)).toBe(true)
  })

  it('identifies macOS Safari', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.MAC_SAFARI,
      platform: 'MacIntel',
      maxTouchPoints: 0,
    })
    expect(isAppleDevice(mockNav)).toBe(true)
  })

  it('identifies macOS via userAgentData when userAgent is generic or empty', () => {
    const mockNav = createMockNavigator({
      userAgent: '',
      platform: '',
      userAgentData: { platform: 'macOS' },
    })
    expect(isAppleDevice(mockNav)).toBe(true)
  })

  it('identifies iOS via userAgentData platform hint', () => {
    const mockNav = createMockNavigator({
      userAgent: '',
      platform: '',
      userAgentData: { platform: 'iOS' },
    })
    expect(isAppleDevice(mockNav)).toBe(true)
  })

  it('rejects platforms that contain "mac" as a substring', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.LINUX_GENERIC,
      platform: 'Linux machine',
    })
    expect(isAppleDevice(mockNav)).toBe(false)
  })

  it('rejects Android devices', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.ANDROID_CHROME,
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    })
    expect(isAppleDevice(mockNav)).toBe(false)
  })

  it('rejects Windows PC', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.WINDOWS_CHROME,
      platform: 'Win32',
      maxTouchPoints: 10,
    })
    expect(isAppleDevice(mockNav)).toBe(false)
  })

  it('rejects Linux desktop', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.LINUX_CHROME,
      platform: 'Linux x86_64',
    })
    expect(isAppleDevice(mockNav)).toBe(false)
  })

  it('handles missing or undefined navigator safely', () => {
    expect(isAppleDevice(undefined)).toBe(false)
  })
})

describe('isIosOrIpad', () => {
  it('identifies iOS via userAgentData platform hint', () => {
    const mockNav = createMockNavigator({
      userAgent: '',
      platform: '',
      userAgentData: { platform: 'iOS' },
    })
    expect(isIosOrIpad(mockNav)).toBe(true)
  })

  it('identifies iPhone Safari user agent', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.IPHONE_SAFARI,
      maxTouchPoints: 5,
    })
    expect(isIosOrIpad(mockNav)).toBe(true)
  })

  it('identifies iPadOS in desktop Safari mode', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.MAC_SAFARI,
      maxTouchPoints: 5,
    })
    expect(isIosOrIpad(mockNav)).toBe(true)
  })

  it('rejects macOS Safari (Macintosh with 0 touch points)', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.MAC_SAFARI,
      maxTouchPoints: 0,
    })
    expect(isIosOrIpad(mockNav)).toBe(false)
  })

  it('rejects Android devices', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.ANDROID_CHROME,
      maxTouchPoints: 5,
    })
    expect(isIosOrIpad(mockNav)).toBe(false)
  })

  it('rejects Windows touchscreen laptops', () => {
    const mockNav = createMockNavigator({
      userAgent: USER_AGENTS.WINDOWS_CHROME,
      maxTouchPoints: 10,
    })
    expect(isIosOrIpad(mockNav)).toBe(false)
  })

  it('handles missing or undefined navigator safely', () => {
    expect(isIosOrIpad(undefined)).toBe(false)
  })
})
