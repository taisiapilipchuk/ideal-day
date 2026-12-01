import { apiRequest } from './api.js'

// Регистрация
export async function registerUser(userData) {
  return apiRequest('/api/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  })
}

// Вход
export async function loginUser(credentials) {
  const data = await apiRequest('/api/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })

  if (data.access_token) {
    localStorage.setItem('access_token', data.access_token)
  }

  return data
}

// Выход
export function logoutUser() {
  localStorage.removeItem('access_token')
}

// Проверка авторизации
export function isAuthenticated() {
  return Boolean(localStorage.getItem('access_token'))
}