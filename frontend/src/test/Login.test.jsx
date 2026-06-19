import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Login from '../pages/Login'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import api from '../services/api'

vi.mock('../services/api')

function renderLogin() {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('Login Page', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('renders login form', () => {
    renderLogin()
    expect(screen.getByText('Stock Control')).toBeInTheDocument()
    expect(screen.getByText('Sistema de Inventario')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ingresa tu usuario')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ingresa tu contrasena')).toBeInTheDocument()
    expect(screen.getByText('Iniciar Sesion')).toBeInTheDocument()
  })

  it('updates username state on input', () => {
    renderLogin()
    const input = screen.getByPlaceholderText('Ingresa tu usuario')
    fireEvent.change(input, { target: { value: 'admin' } })
    expect(input.value).toBe('admin')
  })

  it('updates password state on input', () => {
    renderLogin()
    const input = screen.getByPlaceholderText('Ingresa tu contrasena')
    fireEvent.change(input, { target: { value: 'secret' } })
    expect(input.value).toBe('secret')
  })

  it('toggles password visibility', () => {
    renderLogin()
    const passwordInput = screen.getByPlaceholderText('Ingresa tu contrasena')
    expect(passwordInput.type).toBe('password')

    const toggleButton = screen.getByRole('button', { name: '' })
    fireEvent.click(toggleButton)
    expect(passwordInput.type).toBe('text')
  })

  it('shows error on login failure', async () => {
    api.post.mockRejectedValueOnce({ response: { status: 401 } })

    renderLogin()
    fireEvent.change(screen.getByPlaceholderText('Ingresa tu usuario'), { target: { value: 'wrong' } })
    fireEvent.change(screen.getByPlaceholderText('Ingresa tu contrasena'), { target: { value: 'wrong' } })
    fireEvent.click(screen.getByText('Iniciar Sesion'))

    await waitFor(() => {
      expect(screen.getByText('Usuario o contrasena incorrectos')).toBeInTheDocument()
    })
  })

  it('shows loading state during login', async () => {
    api.post.mockImplementation(() => new Promise(() => {})) // never resolves

    renderLogin()
    fireEvent.change(screen.getByPlaceholderText('Ingresa tu usuario'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByPlaceholderText('Ingresa tu contrasena'), { target: { value: 'admin123' } })
    fireEvent.click(screen.getByText('Iniciar Sesion'))

    await waitFor(() => {
      expect(screen.getByText('Ingresando...')).toBeInTheDocument()
    })
  })

  it('submits form with correct data', async () => {
    api.post.mockResolvedValueOnce({ data: { access_token: 'token123' } })
    api.get.mockResolvedValueOnce({ data: { username: 'admin' } })

    renderLogin()
    fireEvent.change(screen.getByPlaceholderText('Ingresa tu usuario'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByPlaceholderText('Ingresa tu contrasena'), { target: { value: 'admin123' } })
    fireEvent.click(screen.getByText('Iniciar Sesion'))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/login', expect.any(URLSearchParams), expect.any(Object))
    })
  })
})
