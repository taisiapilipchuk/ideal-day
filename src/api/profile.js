import { apiRequest } from './api.js'

// Обновление профиля пользователя
export async function updateUserProfile(profileData) {
  return apiRequest('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(profileData),
  })
}

// Сохранение хронотипа
export async function saveChronotype(chronotype) {
  return updateUserProfile({ chronotype })
}

// Сохранение даты рождения
export async function saveBirthDate(birth_date) {
  return updateUserProfile({ birth_date })
}

// Сохранение хронотипа и даты рождения одновременно
export async function saveOnboardingData(data) {
  return updateUserProfile(data)
}