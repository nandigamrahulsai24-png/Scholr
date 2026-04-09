import React from 'react';
import { motion } from 'motion/react';
import { Palette, Moon, Sun, Monitor, User } from 'lucide-react';
import { cn } from '../lib/utils';
import { useStore, AppSettings } from '../store/useStore';

const ACCENT_COLORS = [
  { name: 'Apple Blue', value: '#0A84FF' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Rose', value: '#F43F5E' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Cyan', value: '#06B6D4' },
];

const BG_GRADIENTS = [
  { name: 'Frost', value: 'from-blue-100 via-white to-purple-100' },
  { name: 'Dawn', value: 'from-orange-100 via-rose-100 to-purple-100' },
  { name: 'Mint', value: 'from-emerald-100 via-teal-50 to-cyan-100' },
  { name: 'Dusk', value: 'from-indigo-100 via-purple-100 to-pink-100' },
  { name: 'Silver', value: 'from-gray-100 via-gray-50 to-gray-200' },
];

export function Settings() {
  const { settings, saveSettings } = useStore();

  const updateSetting = (key: keyof AppSettings, value: any) => {
    saveSettings({ ...settings, [key]: value });
  };

  return (
    <div className="flex flex-col h-full p-4 relative">
      <div className="flex justify-between items-center mb-6 sticky top-0 z-10 bg-white/10 backdrop-blur-md pb-4 border-b border-white/20">
        <h1 className="text-2xl font-bold flex items-center">
          <Palette className="w-6 h-6 mr-2 text-blue-500" style={{ color: settings.accentColor }} />
          Customisation
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-20 space-y-8">
        {/* Profile Section */}
        <section className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-white/30">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <User className="w-5 h-5 mr-2 text-gray-500" />
            Profile
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1 ml-1">Name</label>
              <input
                type="text"
                value={settings.userName || ''}
                onChange={(e) => updateSetting('userName', e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="Your Name"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1 ml-1">Email</label>
              <input
                type="email"
                value={settings.userEmail || ''}
                onChange={(e) => updateSetting('userEmail', e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="your.email@example.com"
              />
            </div>
          </div>
        </section>

        {/* Theme Mode */}
        <section className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-white/30">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Monitor className="w-5 h-5 mr-2 text-gray-500" />
            Appearance
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => updateSetting('isDarkMode', false)}
              className={cn(
                "flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all",
                !settings.isDarkMode ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
              )}
              style={!settings.isDarkMode ? { borderColor: settings.accentColor } : {}}
            >
              <Sun className="w-8 h-8 mb-2 text-orange-500" />
              <span className="font-medium">Light</span>
            </button>
            <button
              onClick={() => updateSetting('isDarkMode', true)}
              className={cn(
                "flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all",
                settings.isDarkMode ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
              )}
              style={settings.isDarkMode ? { borderColor: settings.accentColor } : {}}
            >
              <Moon className="w-8 h-8 mb-2 text-indigo-500" />
              <span className="font-medium">Dark</span>
            </button>
          </div>
        </section>

        {/* Accent Color */}
        <section className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-white/30">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Palette className="w-5 h-5 mr-2 text-gray-500" />
            Accent Colour
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {ACCENT_COLORS.map((color) => (
              <button
                key={color.value}
                onClick={() => updateSetting('accentColor', color.value)}
                className={cn(
                  "flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all",
                  settings.accentColor === color.value ? "border-gray-900 dark:border-white scale-105" : "border-transparent hover:scale-105"
                )}
              >
                <div
                  className="w-10 h-10 rounded-full shadow-inner mb-2"
                  style={{ backgroundColor: color.value }}
                />
                <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{color.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Background Gradient */}
        {!settings.isDarkMode && (
          <section className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm border border-white/30">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <div className="w-5 h-5 mr-2 rounded-full bg-gradient-to-br from-blue-400 to-purple-500" />
              Background Theme
            </h2>
            <div className="grid grid-cols-1 gap-3">
              {BG_GRADIENTS.map((grad) => (
                <button
                  key={grad.value}
                  onClick={() => updateSetting('bgGradient', grad.value)}
                  className={cn(
                    "flex items-center p-4 rounded-2xl border-2 transition-all text-left",
                    settings.bgGradient === grad.value ? "border-blue-500 shadow-md" : "border-gray-200 hover:border-blue-300"
                  )}
                  style={settings.bgGradient === grad.value ? { borderColor: settings.accentColor } : {}}
                >
                  <div className={cn("w-12 h-12 rounded-xl mr-4 bg-gradient-to-br shadow-inner", grad.value)} />
                  <span className="font-medium flex-1">{grad.name}</span>
                  {settings.bgGradient === grad.value && (
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: settings.accentColor }} />
                  )}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
