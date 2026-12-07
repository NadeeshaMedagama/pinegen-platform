import {
  getBackendType,
  getFrontendType,
  getDatabaseTypeFromFrontend,
  getDatabaseTypeFromBackend,
  getFrontendTypeLabel,
  FRONTEND_TO_BACKEND_TYPE,
  BACKEND_TO_FRONTEND_TYPE,
} from '../promptTypeMappings'

describe('promptTypeMappings', () => {
  describe('getBackendType', () => {
    it('should map "code" to "GENERATE"', () => {
      expect(getBackendType('code')).toBe('GENERATE')
    })

    it('should map "fix" to "REFACTOR"', () => {
      expect(getBackendType('fix')).toBe('REFACTOR')
    })

    it('should map "explain" to "EXPLAIN"', () => {
      expect(getBackendType('explain')).toBe('EXPLAIN')
    })

    it('should map "ask" to "CONSULT"', () => {
      expect(getBackendType('ask')).toBe('CONSULT')
    })

    it('should map "chat" to "SMALL_TALK"', () => {
      expect(getBackendType('chat')).toBe('SMALL_TALK')
    })
  })

  describe('getFrontendType', () => {
    it('should map "GENERATE" to "code"', () => {
      expect(getFrontendType('GENERATE')).toBe('code')
    })

    it('should map "REFACTOR" to "fix"', () => {
      expect(getFrontendType('REFACTOR')).toBe('fix')
    })

    it('should map "EXPLAIN" to "explain"', () => {
      expect(getFrontendType('EXPLAIN')).toBe('explain')
    })

    it('should map "CONSULT" to "ask"', () => {
      expect(getFrontendType('CONSULT')).toBe('ask')
    })

    it('should map "SMALL_TALK" to "chat"', () => {
      expect(getFrontendType('SMALL_TALK')).toBe('chat')
    })
  })

  describe('getDatabaseTypeFromFrontend', () => {
    it('should map "code" to "Generate"', () => {
      expect(getDatabaseTypeFromFrontend('code')).toBe('Generate')
    })

    it('should map "fix" to "Generate"', () => {
      expect(getDatabaseTypeFromFrontend('fix')).toBe('Generate')
    })

    it('should map "explain" to "Explain"', () => {
      expect(getDatabaseTypeFromFrontend('explain')).toBe('Explain')
    })

    it('should map "ask" to "Other"', () => {
      expect(getDatabaseTypeFromFrontend('ask')).toBe('Other')
    })

    it('should map "chat" to "Other"', () => {
      expect(getDatabaseTypeFromFrontend('chat')).toBe('Other')
    })
  })

  describe('getDatabaseTypeFromBackend', () => {
    it('should map "GENERATE" to "Generate"', () => {
      expect(getDatabaseTypeFromBackend('GENERATE')).toBe('Generate')
    })

    it('should map "REFACTOR" to "Generate"', () => {
      expect(getDatabaseTypeFromBackend('REFACTOR')).toBe('Generate')
    })

    it('should map "EXPLAIN" to "Explain"', () => {
      expect(getDatabaseTypeFromBackend('EXPLAIN')).toBe('Explain')
    })

    it('should map "CONSULT" to "Other"', () => {
      expect(getDatabaseTypeFromBackend('CONSULT')).toBe('Other')
    })

    it('should map "SMALL_TALK" to "Other"', () => {
      expect(getDatabaseTypeFromBackend('SMALL_TALK')).toBe('Other')
    })
  })

  describe('getFrontendTypeLabel', () => {
    it('should return correct label for "code"', () => {
      expect(getFrontendTypeLabel('code')).toBe('Code')
    })

    it('should return correct label for "fix"', () => {
      expect(getFrontendTypeLabel('fix')).toBe('Fix')
    })

    it('should return correct label for "explain"', () => {
      expect(getFrontendTypeLabel('explain')).toBe('Explain')
    })

    it('should return correct label for "ask"', () => {
      expect(getFrontendTypeLabel('ask')).toBe('Ask')
    })

    it('should return correct label for "chat"', () => {
      expect(getFrontendTypeLabel('chat')).toBe('Chat')
    })
  })

  describe('Mapping consistency', () => {
    it('should have consistent frontend to backend mappings', () => {
      const frontendTypes: Array<'code' | 'fix' | 'explain' | 'ask' | 'chat'> = ['code', 'fix', 'explain', 'ask', 'chat']
      frontendTypes.forEach(frontendType => {
        const backendType = FRONTEND_TO_BACKEND_TYPE[frontendType]
        const mappedBack = BACKEND_TO_FRONTEND_TYPE[backendType]
        expect(mappedBack).toBe(frontendType)
      })
    })

    it('should have all frontend types in mapping', () => {
      const allFrontendTypes = ['code', 'fix', 'explain', 'ask', 'chat'] as const
      allFrontendTypes.forEach(type => {
        expect(FRONTEND_TO_BACKEND_TYPE).toHaveProperty(type)
      })
    })
  })
})

