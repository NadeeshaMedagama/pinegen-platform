import { render, screen } from '@/src/test-utils/test-utils'
import DotsLoader from '../DotsLoader'

describe('DotsLoader', () => {
  it('renders without crashing', () => {
    render(<DotsLoader />)
    const dots = screen.getAllByRole('listitem')
    expect(dots.length).toBeGreaterThan(0)
  })

  it('renders with default props', () => {
    render(<DotsLoader />)
    const dots = screen.getAllByRole('listitem')
    expect(dots).toHaveLength(3)
  })

  it('renders with small size', () => {
    render(<DotsLoader size="small" />)
    const dots = screen.getAllByRole('listitem')
    expect(dots).toHaveLength(3)
  })

  it('renders with medium size (default)', () => {
    render(<DotsLoader size="medium" />)
    const dots = screen.getAllByRole('listitem')
    expect(dots).toHaveLength(3)
  })

  it('renders with large size', () => {
    render(<DotsLoader size="large" />)
    const dots = screen.getAllByRole('listitem')
    expect(dots).toHaveLength(3)
  })

  it('applies custom className', () => {
    const { container } = render(<DotsLoader className="custom-class" />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper).toHaveClass('custom-class')
  })

  it('renders all three dots', () => {
    render(<DotsLoader />)
    const dots = screen.getAllByRole('listitem')
    expect(dots).toHaveLength(3)
    dots.forEach(dot => {
      expect(dot).toHaveClass('dots')
    })
  })
})

