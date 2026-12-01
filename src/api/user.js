import { apiRequest } from './api.js'

// Получение данных текущего пользователя
export async function getCurrentUser() {
  return apiRequest('/api/users/me')
}