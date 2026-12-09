const destinations = /^(?:\/|\/(?:workspace|machine|reports|settings(?:\/profile)?|overview)|\/m\/[a-f0-9]{32}|\/workspace\/[a-f0-9-]{36}(?:\/report)?|\/machines\/[a-f0-9-]{36}(?:\/label|\/reports\/[a-f0-9-]{36})?|\/print\/[a-f0-9-]{36})$/i

export function workspaceDestination(value: unknown) {
  return typeof value === 'string' && destinations.test(value) ? value : '/'
}
export function loginLink(next: string, expired = false) {
  return '/login?next=' + encodeURIComponent(workspaceDestination(next)) + (expired ? '&mode=login&error=expired' : '')
}
