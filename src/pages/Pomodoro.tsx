import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Settings2, Clock as ClockIcon, Coffee, BookOpen, X, SkipForward, SkipBack } from 'lucide-react';
import { cn } from '../lib/utils';
import { useStore } from '../store/useStore';

const PRESET_GROUPS = [
  {
    title: 'Without Break',
    presets: [
      { label: '30 Minutes', study: 30, break: 0, intervals: 1 },
      { label: '1 Hour', study: 60, break: 0, intervals: 1 },
      { label: '2 Hours', study: 120, break: 0, intervals: 1 },
      { label: '3 Hours', study: 180, break: 0, intervals: 1 },
      { label: '4 Hours', study: 240, break: 0, intervals: 1 },
      { label: '5 Hours', study: 300, break: 0, intervals: 1 },
      { label: '6 Hours', study: 360, break: 0, intervals: 1 },
    ]
  },
  {
    title: 'With Breaks',
    presets: [
      { label: '1h (30m study / 5m break)', study: 30, break: 5, intervals: 2 },
      { label: '2h (1h study / 10m break)', study: 60, break: 10, intervals: 2 },
      { label: '3h (1h study / 10m break)', study: 60, break: 10, intervals: 3 },
      { label: '4h (1h study / 10m break)', study: 60, break: 10, intervals: 4 },
      { label: '5h (1h study / 10m break)', study: 60, break: 10, intervals: 5 },
      { label: '6h (1h study / 10m break)', study: 60, break: 10, intervals: 6 },
    ]
  }
];

export function Pomodoro() {
  const { settings, saveSettings } = useStore();
  
  const [studyTime, setStudyTime] = useState(30 * 60);
  const [breakTime, setBreakTime] = useState(0);
  const [intervals, setIntervals] = useState(1);
  const [currentInterval, setCurrentInterval] = useState(1);
  const [mode, setMode] = useState<'study' | 'break'>('study');
  
  const [timeLeft, setTimeLeft] = useState(30 * 60);
  const [totalTime, setTotalTime] = useState(30 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [clockType, setClockType] = useState<'digital' | 'analog'>('digital');
  const [sessionFocusTime, setSessionFocusTime] = useState(0);

  // Custom inputs state
  const [customStudy, setCustomStudy] = useState('30');
  const [customBreak, setCustomBreak] = useState('0');
  const [customIntervals, setCustomIntervals] = useState('1');

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1);
        if (mode === 'study') {
          setSessionFocusTime((time) => time + 1);
        }
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      if (mode === 'study') {
        saveSettings({ 
          ...settings, 
          focusTime: (settings.focusTime || 0) + sessionFocusTime,
          weeklyFocusTime: (settings.weeklyFocusTime || 0) + sessionFocusTime 
        });
        setSessionFocusTime(0);
        
        if (breakTime > 0) {
          switchMode('break', true);
        } else {
          if (currentInterval < intervals) {
            setCurrentInterval(c => c + 1);
            switchMode('study', true);
          } else {
            setCurrentInterval(1);
            switchMode('study', false);
          }
        }
      } else {
        if (currentInterval < intervals) {
          setCurrentInterval(c => c + 1);
          switchMode('study', true);
        } else {
          setCurrentInterval(1);
          switchMode('study', false);
        }
      }
      
      // Play a simple beep sound using Web Audio API
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(mode === 'study' ? 880 : 1046.50, audioCtx.currentTime); // Different notes for study/break end
        
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 1);
      } catch (e) {
        console.error("Audio playback failed", e);
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode, currentInterval, intervals]);

  const switchMode = (newMode: 'study' | 'break', autoStart = false) => {
    if (mode === 'study' && sessionFocusTime > 0) {
      saveSettings({ 
        ...settings, 
        focusTime: (settings.focusTime || 0) + sessionFocusTime,
        weeklyFocusTime: (settings.weeklyFocusTime || 0) + sessionFocusTime 
      });
      setSessionFocusTime(0);
    }
    setMode(newMode);
    const newTotal = newMode === 'study' ? studyTime : breakTime;
    setTotalTime(newTotal);
    setTimeLeft(newTotal);
    setIsActive(autoStart);
  };

  const toggleTimer = () => {
    if (isActive && mode === 'study') {
      // Pausing during study
      saveSettings({ 
        ...settings, 
        focusTime: (settings.focusTime || 0) + sessionFocusTime,
        weeklyFocusTime: (settings.weeklyFocusTime || 0) + sessionFocusTime 
      });
      setSessionFocusTime(0);
    }
    setIsActive(!isActive);
  };

  const skipForward = () => {
    setTimeLeft((prev) => Math.max(0, prev - 30));
  };

  const skipBack = () => {
    setTimeLeft((prev) => Math.min(totalTime, prev + 30));
  };

  const resetTimer = () => {
    if (mode === 'study' && sessionFocusTime > 0) {
      saveSettings({ 
        ...settings, 
        focusTime: (settings.focusTime || 0) + sessionFocusTime,
        weeklyFocusTime: (settings.weeklyFocusTime || 0) + sessionFocusTime 
      });
      setSessionFocusTime(0);
    }
    setIsActive(false);
    setTimeLeft(totalTime);
  };

  const handlePresetSelect = (studyMins: number, breakMins: number, numIntervals: number) => {
    if (mode === 'study' && sessionFocusTime > 0) {
      saveSettings({ 
        ...settings, 
        focusTime: (settings.focusTime || 0) + sessionFocusTime,
        weeklyFocusTime: (settings.weeklyFocusTime || 0) + sessionFocusTime 
      });
      setSessionFocusTime(0);
    }
    
    const newStudyTime = studyMins * 60;
    const newBreakTime = breakMins * 60;
    
    setStudyTime(newStudyTime);
    setBreakTime(newBreakTime);
    setIntervals(numIntervals);
    setCurrentInterval(1);
    
    setCustomStudy(studyMins.toString());
    setCustomBreak(breakMins.toString());
    setCustomIntervals(numIntervals.toString());
    
    setMode('study');
    setTotalTime(newStudyTime);
    setTimeLeft(newStudyTime);
    setIsSettingsOpen(false);
    setIsActive(false);
  };

  const handleCustomSubmit = () => {
    const sMins = parseInt(customStudy) || 25;
    const bMins = parseInt(customBreak) || 5;
    const numInts = parseInt(customIntervals) || 1;
    handlePresetSelect(sMins, bMins, numInts);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  
  const themeColor = mode === 'study' ? (settings?.accentColor || '#3B82F6') : '#10B981'; // Blue for study, Emerald for break

  return (
    <div className="flex flex-col h-full p-6 relative">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-baseline">
          Pomodoro
          {intervals > 1 && (
            <span className="ml-3 text-lg font-medium text-slate-500 dark:text-gray-400">
              Session {currentInterval} of {intervals}
            </span>
          )}
        </h1>
        <div className="flex space-x-2">
          <button
            onClick={() => setClockType(clockType === 'digital' ? 'analog' : 'digital')}
            className="p-2 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/50 dark:border-gray-700 shadow-sm text-slate-800 dark:text-white hover:bg-white/80 dark:hover:bg-gray-700 transition-colors"
          >
            <ClockIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/50 dark:border-gray-700 shadow-sm text-slate-800 dark:text-white hover:bg-white/80 dark:hover:bg-gray-700 transition-colors"
          >
            <Settings2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Current Mode Indicator */}
      <div className="flex justify-center mb-8 z-10">
        <div 
          className={cn(
            "flex items-center px-6 py-2.5 rounded-full font-bold shadow-md", 
            mode === 'study' 
              ? "text-white" 
              : "bg-emerald-500 text-white"
          )}
          style={mode === 'study' ? { backgroundColor: settings?.accentColor || '#3B82F6' } : {}}
        >
          {mode === 'study' ? <BookOpen className="w-4 h-4 mr-2" /> : <Coffee className="w-4 h-4 mr-2" />}
          {mode === 'study' ? 'Study Focus' : 'Break Time'}
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative w-full max-w-md mx-auto">
        <AnimatePresence mode="wait">
          {clockType === 'digital' ? (
            <motion.div
              key="digital"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="relative w-80 h-80 sm:w-96 sm:h-96 flex items-center justify-center"
            >
              {/* Circular Progress */}
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-gray-200 dark:text-gray-700"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke={themeColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="289"
                  strokeDashoffset={289 - (289 * progress) / 100}
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <div className="text-5xl sm:text-6xl font-mono font-light tracking-tighter text-slate-800 dark:text-white">
                {formatTime(timeLeft)}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="analog"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="relative w-80 h-80 sm:w-96 sm:h-96 rounded-full border-4 border-white/50 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 backdrop-blur-xl shadow-2xl flex items-center justify-center"
            >
              {/* Analog Clock Face */}
              {[...Array(12)].map((_, i) => (
                <div
                  key={i}
                  className="absolute inset-4 sm:inset-6 flex justify-center"
                  style={{ transform: `rotate(${i * 30}deg)` }}
                >
                  <div className="w-1 h-3 sm:h-4 bg-gray-300 dark:bg-gray-600 rounded-full" />
                </div>
              ))}
              {/* Hands */}
              {/* Hour Hand */}
              <motion.div
                className="absolute w-1.5 sm:w-2 bg-slate-800 dark:bg-white rounded-full origin-bottom"
                style={{
                  height: '25%',
                  bottom: '50%',
                  rotate: `${((totalTime - timeLeft) / 3600) * 30}deg`, // 30 degrees per hour
                }}
              />
              {/* Minute Hand */}
              <motion.div
                className="absolute w-1 sm:w-1.5 bg-slate-600 dark:bg-gray-200 rounded-full origin-bottom"
                style={{
                  height: '35%',
                  bottom: '50%',
                  rotate: `${((totalTime - timeLeft) / 60) * 6}deg`, // 6 degrees per minute
                }}
              />
              {/* Second Hand */}
              <motion.div
                className="absolute w-0.5 sm:w-1 rounded-full origin-bottom"
                style={{
                  height: '42%',
                  bottom: '50%',
                  backgroundColor: themeColor,
                  rotate: `${(totalTime - timeLeft) * 6}deg`, // 6 degrees per second
                }}
              />
              <div className="absolute w-4 sm:w-5 h-4 sm:h-5 rounded-full shadow-lg z-10" style={{ backgroundColor: themeColor }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="flex justify-center items-center space-x-6 mb-10">
        <button
          onClick={skipBack}
          className="p-4 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/50 dark:border-gray-700 shadow-lg hover:bg-white/80 dark:hover:bg-gray-700 transition-colors text-slate-800 dark:text-white"
        >
          <SkipBack className="w-6 h-6" />
        </button>
        <button
          onClick={toggleTimer}
          className="p-6 rounded-full text-white shadow-xl transition-colors transform hover:scale-105"
          style={{ backgroundColor: themeColor }}
        >
          {isActive ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
        </button>
        <button
          onClick={skipForward}
          className="p-4 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/50 dark:border-gray-700 shadow-lg hover:bg-white/80 dark:hover:bg-gray-700 transition-colors text-slate-800 dark:text-white"
        >
          <SkipForward className="w-6 h-6" />
        </button>
        <button
          onClick={resetTimer}
          className="p-4 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/50 dark:border-gray-700 shadow-lg hover:bg-white/80 dark:hover:bg-gray-700 transition-colors text-slate-800 dark:text-white absolute right-6"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-40 rounded-3xl"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl p-6 z-50 shadow-2xl max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Timer Settings</h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="mb-8">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Custom Duration</h3>
                <div className="flex space-x-4 items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Study (min)</label>
                    <input 
                      type="number" 
                      value={customStudy}
                      onChange={(e) => setCustomStudy(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-none focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-white font-bold text-lg"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Break (min)</label>
                    <input 
                      type="number" 
                      value={customBreak}
                      onChange={(e) => setCustomBreak(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-none focus:ring-2 focus:ring-emerald-500 outline-none text-slate-800 dark:text-white font-bold text-lg"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Sessions</label>
                    <input 
                      type="number" 
                      value={customIntervals}
                      onChange={(e) => setCustomIntervals(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 border-none focus:ring-2 focus:ring-purple-500 outline-none text-slate-800 dark:text-white font-bold text-lg"
                    />
                  </div>
                  <button 
                    onClick={handleCustomSubmit}
                    className="px-6 py-3 rounded-xl bg-blue-500 text-white font-bold shadow-md hover:bg-blue-600 transition-colors h-[52px]"
                    style={{ backgroundColor: settings?.accentColor }}
                  >
                    Set
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {PRESET_GROUPS.map((group, groupIdx) => (
                  <div key={groupIdx}>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">{group.title}</h3>
                    <div className="grid grid-cols-1 gap-3">
                      {group.presets.map((preset, idx) => {
                        const isSelected = studyTime === preset.study * 60 && breakTime === preset.break * 60 && intervals === preset.intervals;
                        return (
                          <button
                            key={idx}
                            onClick={() => handlePresetSelect(preset.study, preset.break, preset.intervals)}
                            className={cn(
                              "p-4 rounded-2xl border-2 transition-all text-left font-medium flex justify-between items-center",
                              isSelected
                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                                : "border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700 text-slate-700 dark:text-gray-300"
                            )}
                          >
                            <span>{preset.label}</span>
                            {isSelected && <div className="w-3 h-3 rounded-full bg-blue-500" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}


