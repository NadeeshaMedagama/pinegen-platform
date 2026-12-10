import { http, HttpResponse } from 'msw'

// Mock API handlers for testing
export const handlers = [
  // Health check
  http.get('/api/health', () => {
    return HttpResponse.json({ 
      ok: true, 
      time: new Date().toISOString() 
    })
  }),

  // Get IP
  http.get('/api/get-ip', () => {
    return HttpResponse.json({ ip: '127.0.0.1' })
  }),

  // Get email by IP
  http.post('/api/auth/email-by-ip', async ({ request }) => {
    const body = await request.json() as { ip: string }
    return HttpResponse.json({ 
      email: body.ip === '127.0.0.1' ? 'test@example.com' : null 
    })
  }),

  // Config
  http.get('/api/config', () => {
    return HttpResponse.json({
      strapiUrl: 'http://localhost:1337',
      backendUrl: 'http://localhost:3001',
    })
  }),

  // Auth endpoints
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email: string; password: string }
    if (body.email === 'test@example.com' && body.password === 'password123') {
      return HttpResponse.json({
        success: true,
        token: 'mock-jwt-token',
        user: {
          email: body.email,
          name: 'Test User',
        },
      })
    }
    return HttpResponse.json(
      { success: false, error: 'Invalid credentials' },
      { status: 401 }
    )
  }),

  http.post('/api/auth/register', async ({ request }) => {
    const body = await request.json() as { email: string; password: string; name?: string }
    return HttpResponse.json({
      success: true,
      message: 'User registered successfully',
      user: {
        email: body.email,
        name: body.name || 'New User',
      },
    })
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ success: true })
  }),

  http.get('/api/auth/user', () => {
    return HttpResponse.json({
      success: true,
      user: {
        email: 'test@example.com',
        name: 'Test User',
        isVerified: true,
      },
    })
  }),

  http.post('/api/auth/check-status', async ({ request }) => {
    const body = await request.json() as { email: string }
    return HttpResponse.json({
      success: true,
      exists: true,
      isVerified: true,
      hasSetPassword: true,
    })
  }),

  // Prompts
  http.get('/api/prompts/last', () => {
    return HttpResponse.json({
      success: true,
      prompt: 'Test prompt',
    })
  }),

  http.post('/api/prompts/save', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      message: 'Prompt saved successfully',
    })
  }),

  // AI Generate
  http.post('/api/ai/generate', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      code: '// Mock generated code',
      explanation: 'Mock explanation',
    })
  }),

  // Status
  http.get('/api/status/check', () => {
    return HttpResponse.json({
      success: true,
      status: 'available',
      queueLength: 0,
    })
  }),

  // Contact
  http.post('/api/contact-us', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      message: 'Message sent successfully',
    })
  }),

  // Notifications
  http.get('/api/notifications', () => {
    return HttpResponse.json({
      success: true,
      notifications: [],
    })
  }),

  // User packages
  http.get('/api/user-packages', () => {
    return HttpResponse.json({
      success: true,
      package: 'pro',
      quota: {
        used: 10,
        total: 100,
      },
    })
  }),

  // Support chat
  http.get('/api/support-chat', () => {
    return HttpResponse.json({
      success: true,
      messages: [],
    })
  }),

  http.post('/api/support-chat', async ({ request }) => {
    const body = (await request.json()) as { message?: string }
    return HttpResponse.json({
      success: true,
      message: {
        id: 'msg-123',
        text: body.message || 'Test message',
        timestamp: new Date().toISOString(),
      },
    })
  }),

  // Pricing
  http.get('/api/pricing', ({ request }) => {
    return HttpResponse.json({
      success: true,
      pricing: {
        proMonthly: 29.99,
        proYearly: 299.99,
        businessMonthly: 99.99,
        businessYearly: 999.99,
      },
    })
  }),

  // Catch-all for unhandled requests
  http.all('*', ({ request }) => {
    console.warn(`Unhandled ${request.method} request to ${request.url}`)
    return HttpResponse.json(
      { error: 'Not found' },
      { status: 404 }
    )
  }),
]

