import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import GlobalSearch from '../components/ui/GlobalSearch'
import { BrowserRouter } from 'react-router-dom'

function renderGlobalSearch(overrides = {}) {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    ...overrides,
  }
  return {
    ...render(
      <BrowserRouter>
        <GlobalSearch {...defaultProps} />
      </BrowserRouter>
    ),
    props: defaultProps,
  }
}

describe('GlobalSearch', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = renderGlobalSearch({ isOpen: false })
    expect(container.innerHTML).toBe('')
  })

  it('renders search input when open', () => {
    renderGlobalSearch()
    expect(screen.getByPlaceholderText('Buscar productos, proveedores, categorías...')).toBeInTheDocument()
  })

  it('renders "Escribe para buscar" hint when empty', () => {
    renderGlobalSearch()
    expect(screen.getByText('Escribe para buscar...')).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn()
    renderGlobalSearch({ onClose })
    const closeBtn = screen.getByRole('button')
    fireEvent.click(closeBtn)
    expect(onClose).toHaveBeenCalled()
  })

  it('updates search term on input', () => {
    renderGlobalSearch()
    const input = screen.getByPlaceholderText('Buscar productos, proveedores, categorías...')
    fireEvent.change(input, { target: { value: 'test' } })
    expect(input.value).toBe('test')
  })

  it('renders keyboard shortcut hints', () => {
    renderGlobalSearch()
    expect(screen.getByText('cerrar')).toBeInTheDocument()
    expect(screen.getByText('navegar')).toBeInTheDocument()
  })
})
