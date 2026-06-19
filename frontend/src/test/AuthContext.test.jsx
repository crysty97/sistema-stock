import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from '../context/AuthContext'
import api from '../services/api'

vi.mock('../services/api')

function TestComponent() {
  const { user, loading, login, logout } = useAuth()
  return (
    <div>
      <span data-testid="loading">{loading.toString()}</span>
      <span data-testid="user">{user ? user.username : 'null'}</span>
      <button onClick={() => login('admin', 'admin123')}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('provides auth context to children', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )
    expect(screen.getByTestId('user')).toHaveTextContent('null')
  })

  it('sets loading to false when no token', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false')
    })
  })

  it('fetches user data when token exists', async () => {
    localStorage.setItem('token', 'test-token')
    api.get.mockResolvedValueOnce({ data: { username: 'admin', role: 'admin' } })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('admin')
    })
  })

  it('clears token on failed /auth/me request', async () => {
    localStorage.setItem('token', 'bad-token')
    api.get.mockRejectedValueOnce({ response: { status: 401 } })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(localStorage.getItem('token')).toBeNull()
    })
  })

  it('login calls API and stores token', async () => {
    api.post.mockResolvedValueOnce({ data: { access_token: 'new-token' } })
    api.get.mockResolvedValueOnce({ data: { username: 'admin' } })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    screen.getByText('Login').click()

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/login', expect.any(URLSearchParams), expect.any(Object))
      expect(localStorage.getItem('token')).toBe('new-token')
      expect(screen.getByTestId('user')).toHaveTextContent('admin')
    })
  })

  it('logout clears token and user', async () => {
    localStorage.setItem('token', 'test-token')
    api.get.mockResolvedValueOnce({ data: { username: 'admin' } })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('admin')
    })

    screen.getByText('Logout').click()

    await waitFor(() => {
      expect(localStorage.getItem('token')).toBeNull()
      expect(screen.getByTestId('user')).toHaveTextContent('null')
    })
  })

  it('throws error when useAuth is used outside AuthProvider', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => {
      render(<TestComponent />)
    }).toThrow('useAuth debe usarse dentro de AuthProvider')
    consoleSpy.mockRestore()
  })
})
