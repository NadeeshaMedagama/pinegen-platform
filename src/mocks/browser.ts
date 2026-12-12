import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

// This configures a request mocking worker with the given request handlers.
// These handlers are used for browser environment (development/testing)
export const worker = setupWorker(...handlers)

