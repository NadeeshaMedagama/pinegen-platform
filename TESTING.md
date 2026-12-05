# Frontend Testing Guide

This document provides information about testing in the frontend application.

## Overview

We use the following testing stack:
- **Jest** - Test runner and assertion library
- **React Testing Library** - Component testing utilities
- **@testing-library/jest-dom** - Custom DOM matchers
- **MSW (Mock Service Worker)** - API mocking for tests

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode (for development)
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run tests in CI mode
```bash
npm run test:ci
```

## Test Structure

Tests are located alongside the code they test:
- Component tests: `app/components/__tests__/ComponentName.test.tsx`
- Utility tests: `app/utils/__tests__/utilityName.test.ts`
- API tests: `app/api/__tests__/routeName.test.ts`

## Writing Tests

### Component Tests

Example component test:

```typescript
import { render, screen, fireEvent } from '@/src/test-utils/test-utils'
import MyComponent from '../MyComponent'

describe('MyComponent', () => {
  it('renders without crashing', () => {
    render(<MyComponent />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })
})
```

### Utility Function Tests

Example utility test:

```typescript
import { myUtilityFunction } from '../myUtility'

describe('myUtilityFunction', () => {
  it('should return expected value', () => {
    expect(myUtilityFunction('input')).toBe('expected output')
  })
})
```

### API Mocking with MSW

API calls are automatically mocked using MSW. Handlers are defined in `src/mocks/handlers.ts`.

To add a new API mock:

```typescript
// In src/mocks/handlers.ts
http.get('/api/my-endpoint', () => {
  return HttpResponse.json({ data: 'mock data' })
})
```

## Coverage Requirements

The following coverage thresholds must be met:
- **Lines**: 70%
- **Statements**: 70%
- **Functions**: 70%
- **Branches**: 70%

These thresholds are enforced in CI and will block PRs if not met.

## CI/CD Integration

Tests run automatically on:
- Pull requests from `develop` → `qa` branch
- Tests must pass and coverage thresholds must be met before merging

## Best Practices

1. **Test user behavior, not implementation details**
   - Focus on what users see and interact with
   - Avoid testing internal state or methods

2. **Write descriptive test names**
   - Use clear, descriptive test descriptions
   - Follow the pattern: "should [expected behavior] when [condition]"

3. **Test edge cases**
   - Test error states
   - Test empty/null inputs
   - Test boundary conditions

4. **Keep tests isolated**
   - Each test should be independent
   - Don't rely on test execution order

5. **Use MSW for API mocking**
   - Don't mock fetch/axios directly
   - Use MSW handlers for consistent API mocking

## Troubleshooting

### Tests fail with "Cannot find module"
- Make sure all dependencies are installed: `npm install`
- Check that file paths in imports are correct

### MSW not working
- Ensure `src/mocks/server.ts` and `src/mocks/handlers.ts` exist
- Check that handlers are properly exported

### Coverage not generating
- Run `npm run test:coverage` to generate coverage report
- Check that `coverage/` directory is in `.gitignore`

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/react)
- [MSW Documentation](https://mswjs.io/docs/)

