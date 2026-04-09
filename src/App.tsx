/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Pomodoro } from './pages/Pomodoro';
import { AITutor } from './pages/AITutor';
import { Notes } from './pages/Notes';
import { Trash } from './pages/Trash';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { useStore } from './store/useStore';
import { auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function App() {
  const { isLoaded, isAuthenticated, settings, init, login, logout, subscribeToFirestore } = useStore();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    let unsubscribeFirestore: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        await login(user.displayName || 'User', user.email || '', user.uid);
        unsubscribeFirestore = subscribeToFirestore(user.uid);
      } else {
        if (unsubscribeFirestore) {
          unsubscribeFirestore();
        }
        logout();
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }, [login, logout, subscribeToFirestore]);

  useEffect(() => {
    if (settings.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.isDarkMode]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Router>
      {!isAuthenticated ? (
        <Routes>
          <Route path="*" element={<Login />} />
        </Routes>
      ) : (
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/pomodoro" element={<Pomodoro />} />
            <Route path="/ai" element={<AITutor />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/trash" element={<Trash />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      )}
    </Router>
  );
}
