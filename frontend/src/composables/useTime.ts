export function useTime() {
  const formatRelativeTime = (date: Date): string => {
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) {
      return `há ${diffInSeconds} segundo${diffInSeconds !== 1 ? 's' : ''}`
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60)
    if (diffInMinutes < 60) {
      return `há ${diffInMinutes} minuto${diffInMinutes !== 1 ? 's' : ''}`
    }

    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) {
      return `há ${diffInHours} hora${diffInHours !== 1 ? 's' : ''}`
    }

    const diffInDays = Math.floor(diffInHours / 24)
    return `há ${diffInDays} dia${diffInDays !== 1 ? 's' : ''}`
  }

  return {
    formatRelativeTime
  }
}
