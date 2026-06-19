import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Pagination from '../components/ui/Pagination'

describe('Pagination', () => {
  const defaultProps = {
    currentPage: 1,
    totalPages: 5,
    onPageChange: vi.fn(),
    totalItems: 50,
    itemsPerPage: 10,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders nothing when totalPages <= 1', () => {
    const { container } = render(<Pagination {...defaultProps} totalPages={1} />)
    expect(container.innerHTML).toBe('')
  })

  it('renders nothing when totalPages is 0', () => {
    const { container } = render(<Pagination {...defaultProps} totalPages={0} />)
    expect(container.innerHTML).toBe('')
  })

  it('renders pagination controls', () => {
    render(<Pagination {...defaultProps} />)
    expect(screen.getByText('Mostrando 1 de 10 de 50')).toBeInTheDocument()
  })

  it('displays correct item range', () => {
    render(<Pagination {...defaultProps} currentPage={3} />)
    expect(screen.getByText('Mostrando 21 de 30 de 50')).toBeInTheDocument()
  })

  it('shows 0 items when totalItems is 0', () => {
    render(<Pagination {...defaultProps} totalItems={0} />)
    expect(screen.getByText('Mostrando 0 de 0 de 0')).toBeInTheDocument()
  })

  it('disables prev button on first page', () => {
    render(<Pagination {...defaultProps} currentPage={1} />)
    const prevButton = screen.getAllByRole('button')[0]
    expect(prevButton).toBeDisabled()
  })

  it('disables next button on last page', () => {
    render(<Pagination {...defaultProps} currentPage={5} />)
    const buttons = screen.getAllByRole('button')
    const nextButton = buttons[buttons.length - 1]
    expect(nextButton).toBeDisabled()
  })

  it('calls onPageChange with correct page number', () => {
    const onPageChange = vi.fn()
    render(<Pagination {...defaultProps} onPageChange={onPageChange} />)
    // Click page 3 button
    const page3Button = screen.getByText('3')
    page3Button.click()
    expect(onPageChange).toHaveBeenCalledWith(3)
  })

  it('calls onPageChange with currentPage - 1 for prev', () => {
    const onPageChange = vi.fn()
    render(<Pagination {...defaultProps} currentPage={3} onPageChange={onPageChange} />)
    const prevButton = screen.getAllByRole('button')[0]
    prevButton.click()
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('calls onPageChange with currentPage + 1 for next', () => {
    const onPageChange = vi.fn()
    render(<Pagination {...defaultProps} currentPage={3} onPageChange={onPageChange} />)
    const buttons = screen.getAllByRole('button')
    const nextButton = buttons[buttons.length - 1]
    nextButton.click()
    expect(onPageChange).toHaveBeenCalledWith(4)
  })

  it('highlights current page', () => {
    render(<Pagination {...defaultProps} currentPage={3} />)
    const page3Button = screen.getByText('3')
    expect(page3Button.className).toContain('bg-blue-600')
  })

  it('renders correct number of page buttons', () => {
    render(<Pagination {...defaultProps} />)
    // 5 pages, so should have 5 page buttons + prev + next
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBe(7) // 5 pages + prev + next
  })
})
