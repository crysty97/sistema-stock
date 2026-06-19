import { describe, it, expect, vi } from 'vitest'
import api from '../services/api'

describe('API Service', () => {
  it('exports an axios instance', () => {
    expect(api).toBeDefined()
    expect(api.defaults).toBeDefined()
  })

  it('has baseURL set to /api', () => {
    expect(api.defaults.baseURL).toBe('/api')
  })

  it('has request interceptors configured', () => {
    expect(api.interceptors.request.handlers.length).toBeGreaterThan(0)
  })

  it('has response interceptors configured', () => {
    expect(api.interceptors.response.handlers.length).toBeGreaterThan(0)
  })

  it('request interceptor adds Authorization header when token exists', () => {
    localStorage.setItem('token', 'test-token-123')
    const config = { headers: {} }
    const handler = api.interceptors.request.handlers[0]
    const result = handler.fulfilled(config)
    expect(result.headers.Authorization).toBe('Bearer test-token-123')
    localStorage.removeItem('token')
  })

  it('request interceptor does not add header when no token', () => {
    localStorage.removeItem('token')
    const config = { headers: {} }
    const handler = api.interceptors.request.handlers[0]
    const result = handler.fulfilled(config)
    expect(result.headers.Authorization).toBeUndefined()
  })

  it('response interceptor passes through successful responses', () => {
    const response = { data: { ok: true } }
    const handler = api.interceptors.response.handlers[0]
    const result = handler.fulfilled(response)
    expect(result).toEqual(response)
  })

  it('response interceptor clears token on 401', () => {
    localStorage.setItem('token', 'expired-token')
    const error = { response: { status: 401 } }
    const handler = api.interceptors.response.handlers[0]
    const result = handler.rejected(error)
    return result.catch(() => {
      expect(localStorage.getItem('token')).toBeNull()
    })
  })
})
