import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, Trash2, Palette, Settings, Home, BookOpen, Clock, Bot, ChevronRight, Moon, Sun } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useStore } from '../store/useStore';

export function Layout({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const location = useLocation();
  const { settings, saveSettings, logout } = useStore();

  const toggleDarkMode = () => {
    saveSettings({ ...settings, isDarkMode: !settings.isDarkMode });
  };

  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
  };

  const bottomNav = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Clock, label: 'Timer', path: '/pomodoro' },
    { icon: Bot, label: 'AI', path: '/ai' },
    { icon: BookOpen, label: 'Notes', path: '/notes' },
  ];

  const menuItems = [
    { icon: Clock, label: 'Pomodoro Timer', sub: 'Focus & break sessions', path: '/pomodoro', color: 'text-orange-500', bg: 'bg-orange-100 dark:bg-orange-900/30' },
    { icon: Bot, label: 'AI Tutor', sub: 'Ask & upload photos', path: '/ai', color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30' },
    { icon: BookOpen, label: 'My Notes', sub: 'All subjects & files', path: '/notes', color: 'text-emerald-500', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  ];

  const bottomMenuItems = [
    { icon: Palette, label: 'Customise', sub: 'Colours & background', path: '/settings', color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-900/30' },
    { icon: Trash2, label: 'Trash Bin', sub: 'Deleted files · 30 days', path: '/trash', color: 'text-gray-500', bg: 'bg-gray-200 dark:bg-gray-800' },
    { icon: Settings, label: 'Settings', sub: 'Preferences & account', path: '/settings', color: 'text-gray-500', bg: 'bg-gray-200 dark:bg-gray-800' },
  ];

  return (
    <div className={cn("min-h-screen w-full relative overflow-hidden transition-colors duration-75 font-sans bg-[#F0F4F8] dark:bg-[#0F172A] text-slate-800 dark:text-white")}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 z-40 flex items-center justify-between px-4 bg-transparent">
        <button
          onClick={() => setIsMenuOpen(true)}
          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          <Menu className="w-7 h-7" />
        </button>
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
          Scholr
        </h1>
        <div className="relative">
          <button 
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-semibold shadow-md hover:ring-2 hover:ring-indigo-300 transition-all"
          >
            {settings.userName?.charAt(0).toUpperCase() || 'R'}
          </button>
          
          <AnimatePresence>
            {isProfileOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsProfileOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-56 rounded-2xl shadow-lg bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 z-50 overflow-hidden"
                >
                  <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{settings.userName}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{settings.userEmail}</p>
                  </div>
                  <div className="p-2">
                    <button 
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
                    >
                      Log out
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-16 h-screen overflow-y-auto pb-24">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className={cn(
        "fixed bottom-0 left-0 right-0 h-20 z-40 flex items-center justify-around px-6 pb-2 rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] backdrop-blur-2xl border-t border-white/20",
        "bg-white/90 dark:bg-gray-900/90"
      )}>
        {bottomNav.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center space-y-1 w-16 relative"
            >
              <div className={cn(
                "p-2 rounded-2xl transition-all duration-300",
                isActive ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              )}>
                <item.icon className={cn("w-6 h-6", isActive && "fill-current")} />
              </div>
              <span className={cn(
                "text-[10px] font-semibold transition-colors",
                isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-gray-500"
              )}>
                {item.label}
              </span>
              {isActive && (
                <motion.div layoutId="bottomNavIndicator" className="w-1 h-1 rounded-full bg-blue-600 dark:bg-blue-400 mt-1 absolute bottom-1" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Hamburger Menu Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={cn(
                "fixed top-0 left-0 bottom-0 w-[85%] max-w-sm z-50 shadow-2xl overflow-y-auto",
                "bg-[#F8FAFC] dark:bg-gray-900"
              )}
            >
              <div className="p-6 pb-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                      Scholr
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">Your premium study companion ✨</p>
                  </div>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors -mt-2 -mr-2"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="px-4 space-y-1 pb-8">
                {menuItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center p-3 rounded-2xl hover:bg-white dark:hover:bg-gray-800 transition-all group"
                  >
                    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mr-4", item.bg, item.color)}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-base">{item.label}</h3>
                      <p className="text-xs text-gray-400">{item.sub}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-400" />
                  </Link>
                ))}

                <div className="my-4 mx-4 border-t border-gray-200 dark:border-gray-800" />

                {/* Appearance Toggle */}
                <div className="flex items-center p-3 rounded-2xl hover:bg-white dark:hover:bg-gray-800 transition-all">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mr-4 bg-yellow-100 text-yellow-500 dark:bg-indigo-900/50 dark:text-indigo-400">
                    {settings?.isDarkMode ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-base">Appearance</h3>
                    <p className="text-xs text-gray-400">{settings?.isDarkMode ? 'Dark Mode' : 'Light Mode'}</p>
                  </div>
                  <button
                    onClick={toggleDarkMode}
                    className={cn(
                      "w-14 h-8 rounded-full p-1 transition-colors duration-300 ease-in-out",
                      settings?.isDarkMode ? "bg-indigo-500" : "bg-blue-200"
                    )}
                  >
                    <motion.div
                      className="w-6 h-6 bg-white rounded-full shadow-md flex items-center justify-center"
                      animate={{ x: settings?.isDarkMode ? 24 : 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    >
                      {settings?.isDarkMode ? <Moon className="w-3 h-3 text-indigo-500" /> : <Sun className="w-3 h-3 text-yellow-500" />}
                    </motion.div>
                  </button>
                </div>

                {bottomMenuItems.map((item) => (
                  <Link
                    key={item.label}
                    to={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center p-3 rounded-2xl hover:bg-white dark:hover:bg-gray-800 transition-all group"
                  >
                    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mr-4", item.bg, item.color)}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-base">{item.label}</h3>
                      <p className="text-xs text-gray-400">{item.sub}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-400" />
                  </Link>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
