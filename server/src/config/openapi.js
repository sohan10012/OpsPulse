export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'OpsPulse API',
    version: '1.0.0',
    description: 'REST API for OpsPulse Cloud Incident & Service Monitoring Dashboard',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1',
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'opspulse_token',
      },
    },
  },
  security: [{ cookieAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'Liveness probe',
        security: [],
        responses: { 200: { description: 'Service is alive' } },
      },
    },
    '/ready': {
      get: {
        summary: 'Readiness probe (checks MongoDB connection)',
        security: [],
        responses: {
          200: { description: 'Service is ready' },
          503: { description: 'Database disconnected' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a new user',
        security: [],
        responses: { 201: { description: 'User registered' }, 409: { description: 'Email in use' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Log in and receive HTTP-only session cookie',
        security: [],
        responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Log out and clear session cookie',
        responses: { 200: { description: 'Logged out' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get current authenticated user',
        responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/services': {
      get: { summary: 'List monitored services', responses: { 200: { description: 'Paginated services' } } },
      post: { summary: 'Register a new service', responses: { 201: { description: 'Service created' } } },
    },
    '/services/{id}': {
      get: { summary: 'Get service details', responses: { 200: { description: 'Service details' } } },
      patch: { summary: 'Update service', responses: { 200: { description: 'Service updated' } } },
      delete: { summary: 'Delete service and historical records', responses: { 200: { description: 'Service deleted' } } },
    },
    '/services/{id}/check': {
      post: { summary: 'Trigger an immediate manual health check', responses: { 200: { description: 'Check executed' } } },
    },
    '/services/{id}/monitoring': {
      patch: { summary: 'Enable or pause service monitoring', responses: { 200: { description: 'Monitoring state updated' } } },
    },
    '/services/{id}/checks': {
      get: { summary: 'List historical health checks for a service', responses: { 200: { description: 'Paginated health checks' } } },
    },
    '/services/{id}/analytics': {
      get: { summary: 'Get service-level latency and uptime analytics', responses: { 200: { description: 'Service analytics' } } },
    },
    '/incidents': {
      get: { summary: 'List incidents', responses: { 200: { description: 'Paginated incidents' } } },
      post: { summary: 'Create a manual incident', responses: { 201: { description: 'Incident created' } } },
    },
    '/incidents/{id}': {
      get: { summary: 'Get incident details and timeline', responses: { 200: { description: 'Incident details' } } },
      patch: { summary: 'Update incident severity, status, or details', responses: { 200: { description: 'Incident updated' } } },
    },
    '/incidents/{id}/acknowledge': {
      post: { summary: 'Acknowledge an incident', responses: { 200: { description: 'Incident acknowledged' } } },
    },
    '/incidents/{id}/notes': {
      post: { summary: 'Add an investigation note to incident timeline', responses: { 200: { description: 'Note added' } } },
    },
    '/incidents/{id}/resolve': {
      post: { summary: 'Resolve an incident', responses: { 200: { description: 'Incident resolved' } } },
    },
    '/dashboard/summary': {
      get: { summary: 'Get dashboard KPI summary', responses: { 200: { description: 'Dashboard summary' } } },
    },
    '/dashboard/analytics': {
      get: { summary: 'Get dashboard chart analytics', responses: { 200: { description: 'Dashboard analytics' } } },
    },
    '/activity': {
      get: { summary: 'List operational activity logs', responses: { 200: { description: 'Paginated activity logs' } } },
    },
    '/account/profile': {
      patch: { summary: 'Update user profile name', responses: { 200: { description: 'Profile updated' } } },
    },
    '/account/password': {
      patch: { summary: 'Update user password', responses: { 200: { description: 'Password updated' } } },
    },
  },
};
