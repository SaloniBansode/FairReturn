import { createContext, useContext, useMemo, useState } from 'react'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Return evidence received', detail: 'FR-2024-1048 has new customer evidence.', unread: true },
    { id: 2, title: 'Inspection assigned', detail: 'A product inspection is ready for review.', unread: true },
  ])

  const value = useMemo(() => ({
    notifications,
    markNotificationsRead: () => setNotifications(items => items.map(item => ({ ...item, unread: false }))),
  }), [notifications])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  return useContext(AppContext)
}
