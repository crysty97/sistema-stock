import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import PrintLabel from '../components/ui/PrintLabel'

describe('PrintLabel', () => {
  const mockProduct = {
    name: 'Widget Pro',
    sku: 'WGT-001',
    price: 29.99,
    category: { name: 'Electronics' },
  }

  const mockQrUrl = 'data:image/png;base64,abc123'

  it('renders product info', () => {
    render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={vi.fn()} />)
    expect(screen.getByText('Widget Pro')).toBeInTheDocument()
    expect(screen.getByText('SKU: WGT-001')).toBeInTheDocument()
    expect(screen.getByText('Electronics')).toBeInTheDocument()
    expect(screen.getByText('$29.99')).toBeInTheDocument()
  })

  it('renders QR code image', () => {
    render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={vi.fn()} />)
    const img = screen.getByAltText('QR WGT-001')
    expect(img).toBeInTheDocument()
    expect(img.src).toContain('abc123')
  })

  it('handles string category', () => {
    const product = { ...mockProduct, category: 'General' }
    render(<PrintLabel product={product} qrUrl={null} onClose={vi.fn()} />)
    expect(screen.getByText('General')).toBeInTheDocument()
  })

  it('handles null category', () => {
    const product = { ...mockProduct, category: null }
    render(<PrintLabel product={product} qrUrl={null} onClose={vi.fn()} />)
    expect(screen.getByText('Widget Pro')).toBeInTheDocument()
  })

  it('calls onClose when cancel is clicked', () => {
    const onClose = vi.fn()
    render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={onClose} />)
    fireEvent.click(screen.getByText('Cancelar'))
    expect(onClose).toHaveBeenCalled()
  })

  it('calls onClose when overlay is clicked', () => {
    const onClose = vi.fn()
    const { container } = render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={onClose} />)
    const overlay = container.querySelector('.fixed')
    fireEvent.click(overlay)
    expect(onClose).toHaveBeenCalled()
  })

  it('does not call onClose when dialog content is clicked', () => {
    const onClose = vi.fn()
    const { container } = render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={onClose} />)
    const dialog = container.querySelector('.bg-white')
    fireEvent.click(dialog)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('formats price with 2 decimals', () => {
    const product = { ...mockProduct, price: 10 }
    render(<PrintLabel product={product} qrUrl={null} onClose={vi.fn()} />)
    expect(screen.getByText('$10.00')).toBeInTheDocument()
  })

  it('shows print button', () => {
    render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={vi.fn()} />)
    expect(screen.getByText('Imprimir')).toBeInTheDocument()
  })

  it('shows close button', () => {
    render(<PrintLabel product={mockProduct} qrUrl={mockQrUrl} onClose={vi.fn()} />)
    expect(screen.getByText('Cancelar')).toBeInTheDocument()
  })
})
