import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Spinner, EmptyState, ConfirmDialog, showSuccess, showError } from '../components/ui/UIComponents'
import { Package } from 'lucide-react'

describe('Spinner', () => {
  it('renders a loading spinner', () => {
    render(<Spinner />)
    expect(screen.getByText('', { selector: '.animate-spin' })).toBeInTheDocument()
  })

  it('has the correct CSS classes', () => {
    render(<Spinner />)
    const spinner = screen.getByText('', { selector: '.animate-spin' })
    expect(spinner.className).toContain('animate-spin')
  })
})

describe('EmptyState', () => {
  it('renders title and description', () => {
    render(<EmptyState title="Sin resultados" description="No hay datos disponibles" />)
    expect(screen.getByText('Sin resultados')).toBeInTheDocument()
    expect(screen.getByText('No hay datos disponibles')).toBeInTheDocument()
  })

  it('renders without description', () => {
    render(<EmptyState title="Vacío" />)
    expect(screen.getByText('Vacío')).toBeInTheDocument()
  })

  it('renders with icon', () => {
    render(<EmptyState icon={Package} title="Vacío" />)
    expect(screen.getByText('Vacío')).toBeInTheDocument()
  })
})

describe('ConfirmDialog', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ConfirmDialog isOpen={false} title="Test" message="Are you sure?" />
    )
    expect(container.innerHTML).toBe('')
  })

  it('renders dialog when isOpen is true', () => {
    render(
      <ConfirmDialog isOpen={true} title="Eliminar" message="¿Estás seguro?" />
    )
    expect(screen.getAllByText('Eliminar').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('¿Estás seguro?')).toBeInTheDocument()
    expect(screen.getByText('Cancelar')).toBeInTheDocument()
  })

  it('calls onConfirm when confirm button is clicked', () => {
    let called = false
    render(
      <ConfirmDialog isOpen={true} title="Test" message="?" onConfirm={() => { called = true }} />
    )
    const confirmBtn = screen.getAllByText('Eliminar').find(el => el.tagName === 'BUTTON')
    fireEvent(confirmBtn, new Event('click', { bubbles: true }))
    expect(called).toBe(true)
  })

  it('calls onCancel when cancel button is clicked', () => {
    let called = false
    render(
      <ConfirmDialog isOpen={true} title="Test" message="?" onCancel={() => { called = true }} />
    )
    screen.getByText('Cancelar').click()
    expect(called).toBe(true)
  })
})

describe('showSuccess / showError', () => {
  it('showSuccess is a function', () => {
    expect(typeof showSuccess).toBe('function')
  })

  it('showError is a function', () => {
    expect(typeof showError).toBe('function')
  })
})
