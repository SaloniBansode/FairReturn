export function apiErrorMessage(error, fallback) {
  if (!error.response) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The request timed out. Please try again.'
    }
    if (error.request) {
      return 'Unable to reach the FairReturn service. Check your connection and try again.'
    }
  }

  const apiError = error.response?.data?.error
  const details = Array.isArray(apiError?.details)
    ? apiError.details
      .map(detail => {
        if (typeof detail?.message !== 'string') return ''
        return detail.path ? `${detail.path}: ${detail.message}` : detail.message
      })
      .filter(Boolean)
    : []

  return details.length
    ? details.join(' ')
    : apiError?.message || fallback
}
