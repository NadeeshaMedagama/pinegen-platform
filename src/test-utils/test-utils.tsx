import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'

// Note: NextIntlClientProvider is mocked globally in jest.setup.js
// So we don't need to import or use it here - the mock will handle it

// Custom render function that includes providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  // Since NextIntlClientProvider is mocked to just return children,
  // we can just return children directly or wrap in a simple div if needed
  return <>{children}</>
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything
export * from '@testing-library/react'
export { customRender as render }

// Helper function to wait for async operations
export const waitForAsync = () => new Promise(resolve => setTimeout(resolve, 0))

// Helper to create mock user
export const createMockUser = (overrides = {}) => ({
  email: 'test@example.com',
  name: 'Test User',
  isVerified: true,
  hasSetPassword: true,
  ...overrides,
})

// Helper to create mock API response
export const createMockResponse = (data: any, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => data,
  text: async () => JSON.stringify(data),
})

