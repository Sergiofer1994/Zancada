import apiBaseUrl from './apiConfig'

const getStoredUser = () => {
  const storedUser = localStorage.getItem('user')
  if (!storedUser) {
    return null
  }
  return JSON.parse(storedUser)
}

const getToken = () => {
  const user = getStoredUser()
  return user ? user.token : null
}

const getRefreshToken = () => {
  const user = getStoredUser()
  return user ? user.refreshToken : null
}

const updateAccessToken = (newToken) => {
  const user = getStoredUser()
  if (user) {
    user.token = newToken
    localStorage.setItem('user', JSON.stringify(user))
  }
}

const clearSessionAndRedirect = () => {
  localStorage.removeItem('user')
  window.location.href = '/'
}

const refreshAccessToken = async () => {
  const refreshToken = getRefreshToken()

  if (!refreshToken) {
    return null
  }

  const response = await fetch(`${apiBaseUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!response.ok) {
    return null
  }

  const data = await response.json()
  updateAccessToken(data.token)
  return data.token
}

const sendRequest = (path, options, token) => {
  const headers = { ...options.headers }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return fetch(`${apiBaseUrl}${path}`, { ...options, headers })
}

const apiClient = async (path, options = {}) => {
  const token = getToken()
  let response = await sendRequest(path, options, token)

  if (response.status === 401 || response.status === 403) {
    const newToken = await refreshAccessToken()

    if (!newToken) {
      clearSessionAndRedirect()
      throw new Error('Session expired')
    }

    response = await sendRequest(path, options, newToken)

    if (response.status === 401 || response.status === 403) {
      clearSessionAndRedirect()
      throw new Error('Session expired')
    }
  }

  return response
}

export default apiClient