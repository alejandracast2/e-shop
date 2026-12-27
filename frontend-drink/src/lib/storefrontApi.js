const FALLBACK_API_URL = 'http://localhost:4000'

function sanitizeBaseUrl(baseUrl) {
  return (baseUrl || FALLBACK_API_URL).replace(/\/+$/, '')
}

function appendQueryValue(searchParams, key, value) {
  if (Array.isArray(value)) {
    value.forEach((entry) => appendQueryValue(searchParams, key, entry))
    return
  }

  if (value === undefined || value === null || value === '') {
    return
  }

  searchParams.append(key, String(value))
}

function buildQueryString(query = {}) {
  const searchParams = new URLSearchParams()

  Object.entries(query).forEach(([key, value]) => {
    appendQueryValue(searchParams, key, value)
  })

  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

async function parseResponseBody(response) {
  const rawBody = await response.text()

  if (!rawBody) {
    return null
  }

  try {
    return JSON.parse(rawBody)
  } catch {
    return rawBody
  }
}

function resolveErrorMessage(payload, status) {
  const fallbackMessage = `Request failed (${status})`

  if (!payload) {
    return fallbackMessage
  }

  if (typeof payload === 'string') {
    return payload
  }

  if (Array.isArray(payload.message)) {
    return payload.message.join(', ')
  }

  if (typeof payload.message === 'string') {
    return payload.message
  }

  return fallbackMessage
}

const configuredApi = sanitizeBaseUrl(import.meta.env.VITE_API_URL || (import.meta.env.DEV ? FALLBACK_API_URL : '/api'))
const useProxy = import.meta.env.DEV && configuredApi === FALLBACK_API_URL

export function storefrontImage(url) {
  if (!url) return ''
  // Existing demo content uses absolute addresses from the development computer.
  if (url.startsWith('http://localhost:3000/')) return url.slice('http://localhost:3000'.length)
  if (url.startsWith(FALLBACK_API_URL + '/storefront/')) return storefrontEnvironment.apiUrl + url.slice(FALLBACK_API_URL.length)
  if (url.startsWith('/storefront/')) return storefrontEnvironment.apiUrl + url
  return url
}

export const storefrontEnvironment = {
  apiUrl: useProxy ? '/api' : configuredApi,
  storeSlug: import.meta.env.VITE_STORE_SLUG,
  storeId: import.meta.env.VITE_STORE_ID,
}

export function buildStorefrontHeaders(customHeaders = {}, hasBody = false) {
  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  }

  if (hasBody && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (storefrontEnvironment.storeSlug && !headers['x-store-slug']) {
    headers['x-store-slug'] = storefrontEnvironment.storeSlug
  }

  if (storefrontEnvironment.storeId && !headers['x-store-id']) {
    headers['x-store-id'] = storefrontEnvironment.storeId
  }

  return headers
}

export async function storefrontRequest(path, options = {}) {
  const { method = 'GET', query, body, headers } = options
  const hasBody = body !== undefined
  const requestUrl = `${storefrontEnvironment.apiUrl}${path}${buildQueryString(query)}`

  const response = await fetch(requestUrl, {
    method,
    headers: buildStorefrontHeaders(headers, hasBody),
    credentials: 'include',
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  })

  const payload = await parseResponseBody(response)

  if (!response.ok) {
    throw new Error(resolveErrorMessage(payload, response.status))
  }

  return payload
}
