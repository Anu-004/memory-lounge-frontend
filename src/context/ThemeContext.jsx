import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext()

export function ThemeProvider({ children }) {
  const [themeColor, setThemeColor] = useState(
    localStorage.getItem('theme_color') || '#A78BFA'
  )
  const [themeMode, setThemeMode] = useState(
    localStorage.getItem('theme_mode') || 'light'
  )

  useEffect(() => {
    document.documentElement.style.setProperty('--theme', themeColor)
    localStorage.setItem('theme_color', themeColor)
    localStorage.setItem('theme_mode', themeMode)
  }, [themeColor, themeMode])

  return (
    <ThemeContext.Provider value={{ themeColor, setThemeColor, themeMode, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)