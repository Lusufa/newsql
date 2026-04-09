import { Moon, Sun } from "lucide-react"
import { useTheme } from "@/src/components/theme-provider"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="flex bg-muted/50 p-1 rounded-full border border-border shadow-inner gap-1 invisible">
        <div className="p-2 h-8 w-8" />
        <div className="p-2 h-8 w-8" />
      </div>
    )
  }

  const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches
  const isDark = theme === "dark" || (theme === "system" && isSystemDark)

  return (
    <div className="flex bg-muted/50 p-1 rounded-full border border-border shadow-inner gap-1">
      <button
        onClick={() => setTheme("light")}
        className={cn(
          "p-2 rounded-full transition-all duration-300 flex items-center justify-center",
          !isDark 
            ? "bg-background text-foreground shadow-sm scale-100" 
            : "text-muted-foreground hover:text-foreground hover:bg-background/50 scale-95 hover:scale-100"
        )}
        title="Light Mode"
      >
        <Sun className="h-4 w-4" />
      </button>
      <button
        onClick={() => setTheme("dark")}
        className={cn(
          "p-2 rounded-full transition-all duration-300 flex items-center justify-center",
          isDark 
            ? "bg-background text-foreground shadow-sm scale-100" 
            : "text-muted-foreground hover:text-foreground hover:bg-background/50 scale-95 hover:scale-100"
        )}
        title="Dark Mode"
      >
        <Moon className="h-4 w-4" />
      </button>
    </div>
  )
}
