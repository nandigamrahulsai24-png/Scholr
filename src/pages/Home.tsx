import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Clock, Bot, BookOpen, ChevronRight, Edit3 } from 'lucide-react';
import { cn } from '../lib/utils';
import { useStore } from '../store/useStore';

export function Home() {
  const { settings, notes } = useStore();

  const cards = [
    {
      title: 'Pomodoro Timer',
      description: 'Focus sessions · Custom durations',
      icon: Clock,
      path: '/pomodoro',
      color: 'text-white',
      bg: 'bg-gradient-to-br from-orange-400 to-orange-600',
    },
    {
      title: 'AI Tutor',
      description: 'Ask anything · Upload photos',
      icon: Bot,
      path: '/ai',
      color: 'text-white',
      bg: 'bg-gradient-to-br from-blue-400 to-blue-600',
    },
    {
      title: 'My Notes',
      description: `${notes.filter(n => !n.isDeleted).length} files · Math, Physics +3`,
      icon: BookOpen,
      path: '/notes',
      color: 'text-white',
      bg: 'bg-gradient-to-br from-emerald-400 to-emerald-600',
    },
  ];

  return (
    <div className="p-6 space-y-8">
      <header className="mb-6 mt-2">
        <h1 className="text-4xl font-bold tracking-tight mb-2 text-blue-600 dark:text-blue-400">
          {settings.userName || 'Rahul'} <span className="text-3xl">👋</span>
        </h1>
        <p className="text-base text-gray-500 dark:text-gray-400 mb-4">Ready to learn something new today?</p>
        <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400 font-medium text-sm shadow-sm border border-red-200 dark:border-red-800/50">
          🔥 building a better you
        </div>
      </header>

      <div>
        <h2 className="text-xs font-bold tracking-widest text-gray-400 uppercase mb-4 ml-1">Quick Access</h2>
        <div className="grid grid-cols-1 gap-4">
          {cards.map((card, index) => (
            <Link key={card.title} to={card.path}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "flex items-center p-4 rounded-3xl shadow-sm border transition-all",
                  "bg-white/90 dark:bg-gray-800/80 border-white/50 dark:border-gray-700 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"
                )}
              >
                <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg mr-4", card.bg, card.color)}>
                  <card.icon className="w-8 h-8" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-white">{card.title}</h3>
                  <p className="text-sm text-gray-400 mt-0.5">{card.description}</p>
                </div>
                <div className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-bold tracking-widest text-gray-400 uppercase mb-4 ml-1">Today's Stats</h2>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className={cn(
            "p-5 rounded-3xl shadow-sm border relative overflow-hidden",
            "bg-white/90 dark:bg-gray-800/80 border-white/50 dark:border-gray-700 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"
          )}>
            <Clock className="absolute top-4 right-4 w-4 h-4 text-gray-300" />
            <div className="text-3xl font-bold text-slate-800 dark:text-white mb-1">
              {settings?.focusTime ? `${Math.floor(settings.focusTime / 3600)}h ${Math.floor((settings.focusTime % 3600) / 60)}m` : '0h 0m'}
            </div>
            <div className="text-xs text-gray-400 font-medium">Focus time</div>
          </div>
          <div className={cn(
            "p-5 rounded-3xl shadow-sm border relative overflow-hidden",
            "bg-white/90 dark:bg-gray-800/80 border-white/50 dark:border-gray-700 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"
          )}>
            <Edit3 className="absolute top-4 right-4 w-4 h-4 text-gray-300" />
            <div className="text-3xl font-bold text-slate-800 dark:text-white mb-1">{notes.filter(n => !n.isDeleted).length}</div>
            <div className="text-xs text-gray-400 font-medium">Notes added</div>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-end mb-2">
            <h3 className="font-bold text-slate-800 dark:text-white">Weekly Stats (Goal: 10h)</h3>
            <span className="text-sm text-gray-400 font-medium">
              {Math.min(100, Math.round(((settings?.weeklyFocusTime || 0) / 36000) * 100))}%
            </span>
          </div>
          <div className="h-2.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.round(((settings?.weeklyFocusTime || 0) / 36000) * 100))}%` }}
              transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
            />
          </div>
          <div className="mt-2 text-xs text-gray-400 font-medium">
            Total this week: {settings?.weeklyFocusTime ? `${Math.floor(settings.weeklyFocusTime / 3600)}h ${Math.floor((settings.weeklyFocusTime % 3600) / 60)}m` : '0h 0m'}
          </div>
        </div>
      </div>
    </div>
  );
}
