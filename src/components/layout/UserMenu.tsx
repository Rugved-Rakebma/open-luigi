import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Settings } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'
import type { NavigationScreen } from './MainLayout'

// UserMenuItem type definition for extensibility
interface UserMenuItem {
  id: string
  icon: React.ReactNode
  label: string
  subtext?: string
  action?: () => void // For actions
  screen?: NavigationScreen // For navigation items
  showInCollapsed?: boolean // Whether to show in collapsed state
}

interface UserMenuProps {
  collapsed: boolean
  currentScreen: NavigationScreen
  onLogout?: () => void
  onNavigateToScreen: (screen: NavigationScreen) => void
}

export function UserMenu({
  collapsed,
  currentScreen,
  onNavigateToScreen
}: UserMenuProps) {
  const { state: authState } = useAuth()
  const [isHovered, setIsHovered] = useState(false)

  if (!authState.user || !authState.isAuthenticated) return null

  const user = authState.user

  // Get user initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  // Define menu items - simplified for open source (no logout)
  const menuItems: UserMenuItem[] = [
    {
      id: 'account',
      icon: (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
          {getInitials(user.name)}
        </div>
      ),
      label: user.name,
      subtext: user.email,
      screen: 'chats', // Default screen for account
      showInCollapsed: true
    },
    {
      id: 'settings',
      icon: (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/90 hover:bg-primary text-primary-foreground transition-colors">
          <Settings className="h-4 w-4" />
        </div>
      ),
      label: 'Settings',
      screen: 'settings',
      showInCollapsed: true
    }
  ]

  // Determine active item based on current screen
  const activeItem = currentScreen === 'settings'
    ? menuItems.find(item => item.id === 'settings')!
    : menuItems.find(item => item.id === 'account')!

  // Get other items (not including active)
  const otherItems = menuItems.filter(item => item.id !== activeItem.id)

  // Handle item click
  const handleItemClick = (item: UserMenuItem) => {
    if (item.action) {
      item.action()
    } else if (item.screen) {
      onNavigateToScreen(item.screen)
    }
  }

  return (
    <div
      className="relative z-50 overflow-visible"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={cn(
        "flex items-center h-10", // Fixed height to prevent jumping
        collapsed ? "justify-center" : "gap-2"
      )}>
        {/* Main active item display */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 p-0 hover:bg-transparent"
          onClick={() => handleItemClick(activeItem)}
        >
          {activeItem.icon}
        </Button>

        {/* Expanded mode: show active item info or hover menu */}
        {!collapsed && (
          <div className="relative flex items-center flex-1 min-w-0 h-full">
            {/* Active item info - shows when not hovered */}
            <AnimatePresence mode="wait">
              {!isHovered && (
                <motion.div
                  key="info"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="flex flex-col text-left min-w-0"
                >
                  <span className="text-sm font-medium truncate">{activeItem.label}</span>
                  {activeItem.subtext && (
                    <span className="text-xs text-muted-foreground truncate">{activeItem.subtext}</span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Hover menu - shows other items */}
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  className="flex items-center gap-2 absolute left-0"
                >
                  {otherItems.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.08 }}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleItemClick(item)}
                        className="h-8 w-8 p-0 hover:bg-transparent"
                        title={item.label}
                      >
                        {item.icon}
                      </Button>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Collapsed mode: show menu vertically on hover */}
        {collapsed && (
          <AnimatePresence>
            {isHovered && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
                className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 flex flex-col gap-2"
              >
                {otherItems.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.08 }}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleItemClick(item)}
                      className="h-8 w-8 p-0 hover:bg-transparent"
                      title={item.label}
                    >
                      {item.icon}
                    </Button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
