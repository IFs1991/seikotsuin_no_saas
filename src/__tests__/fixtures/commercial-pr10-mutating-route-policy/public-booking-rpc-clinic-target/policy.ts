export const mutatingRoutePolicies = [
  {
    route: '/api/example',
    methods: ['POST', 'PATCH', 'PUT', 'DELETE'],
    classification: 'AUTH_SCOPED_UNBILLED',
    clinicScope: 'required',
    billing: 'explicit-exception',
    auth: 'supabase-user',
    idempotency: 'recommended',
    rateLimit: 'middleware',
    exceptionReason: 'Fixture checks the clinic argument of booking RPCs.',
    owner: 'fixture-owner',
  },
  {
    route: '/api/matching',
    methods: ['POST', 'PATCH'],
    classification: 'AUTH_SCOPED_UNBILLED',
    clinicScope: 'required',
    billing: 'explicit-exception',
    auth: 'supabase-user',
    idempotency: 'recommended',
    rateLimit: 'middleware',
    exceptionReason: 'Fixture uses the authorized clinic for both Yoi RPCs.',
    owner: 'fixture-owner',
  },
];
export const sideEffectingGetPolicies = [];
