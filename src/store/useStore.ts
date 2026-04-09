import { create } from 'zustand';
import { get, set } from 'idb-keyval';
import { auth, db } from '../firebase';
import { signOut } from 'firebase/auth';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

export interface Note {
  id: string;
  title: string;
  subject: string;
  content: string; // text or base64 image
  type: 'text' | 'image';
  date: number;
  isDeleted: boolean;
}

export interface AppSettings {
  accentColor: string;
  bgGradient: string;
  isDarkMode: boolean;
  focusTime: number; // daily focus time in seconds
  weeklyFocusTime: number; // weekly focus time in seconds
  lastResetDate: string; // YYYY-MM-DD
  lastWeeklyResetDate: string; // YYYY-MM-DD (start of the week)
  userName: string;
  userEmail: string;
}

const DEFAULT_SUBJECTS = ['Math A', 'Math B', 'Physics', 'Chemistry', 'Important Points'];

const DEFAULT_SETTINGS: AppSettings = {
  accentColor: '#0A84FF', // Apple blue
  bgGradient: 'from-blue-100 via-white to-purple-100',
  isDarkMode: false,
  focusTime: 0,
  weeklyFocusTime: 0,
  lastResetDate: new Date().toISOString().split('T')[0],
  lastWeeklyResetDate: new Date().toISOString().split('T')[0],
  userName: 'Rahul',
  userEmail: 'nandigamrahulsai24@gmail.com',
};

interface StoreState {
  notes: Note[];
  subjects: string[];
  settings: AppSettings;
  isLoaded: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  saveNotes: (notes: Note[] | ((prev: Note[]) => Note[])) => Promise<void>;
  saveSubjects: (subjects: string[]) => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;
  init: () => Promise<void>;
  login: (name: string, email: string, uid: string) => Promise<void>;
  logout: () => Promise<void>;
  subscribeToFirestore: (uid: string) => () => void;
}

export const useStore = create<StoreState>((setStore, getStore) => ({
  notes: [],
  subjects: DEFAULT_SUBJECTS,
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  isAuthenticated: false,
  userId: null,

  saveNotes: async (newNotes: Note[] | ((prev: Note[]) => Note[])) => {
    const currentNotes = getStore().notes;
    const resolvedNotes = typeof newNotes === 'function' ? newNotes(currentNotes) : newNotes;
    setStore({ notes: resolvedNotes });
    await set('eduglass_notes', resolvedNotes);

    const userId = getStore().userId;
    if (userId) {
      try {
        for (const note of resolvedNotes) {
          const oldNote = currentNotes.find(n => n.id === note.id);
          if (!oldNote || JSON.stringify(oldNote) !== JSON.stringify(note)) {
            await setDoc(doc(db, 'users', userId, 'notes', note.id), { ...note, userId });
          }
        }
        for (const oldNote of currentNotes) {
          if (!resolvedNotes.find(n => n.id === oldNote.id)) {
            await deleteDoc(doc(db, 'users', userId, 'notes', oldNote.id));
          }
        }
      } catch (error) {
        console.error("Firestore error", error);
      }
    }
  },

  saveSubjects: async (newSubjects: string[]) => {
    const currentSubjects = getStore().subjects;
    setStore({ subjects: newSubjects });
    await set('eduglass_subjects', newSubjects);

    const userId = getStore().userId;
    if (userId) {
      try {
        for (const sub of newSubjects) {
          if (!currentSubjects.includes(sub)) {
            await setDoc(doc(db, 'users', userId, 'subjects', sub), { name: sub, userId });
          }
        }
        for (const oldSub of currentSubjects) {
          if (!newSubjects.includes(oldSub)) {
            await deleteDoc(doc(db, 'users', userId, 'subjects', oldSub));
          }
        }
      } catch (error) {
        console.error("Firestore error", error);
      }
    }
  },

  saveSettings: async (newSettings: AppSettings) => {
    setStore({ settings: newSettings });
    await set('eduglass_settings', newSettings);

    const userId = getStore().userId;
    if (userId) {
      try {
        await setDoc(doc(db, 'users', userId, 'settings', 'profile'), newSettings);
      } catch (error) {
        console.error("Firestore error", error);
      }
    }
  },

  login: async (name: string, email: string, uid: string) => {
    const settings = getStore().settings;
    const newSettings = { ...settings, userName: name, userEmail: email };
    setStore({ isAuthenticated: true, settings: newSettings, userId: uid });
    set('eduglass_auth', true);
    set('eduglass_settings', newSettings);

    const currentNotes = getStore().notes;
    const currentSubjects = getStore().subjects;
    
    try {
      for (const note of currentNotes) {
        await setDoc(doc(db, 'users', uid, 'notes', note.id), { ...note, userId: uid }, { merge: true });
      }
      for (const sub of currentSubjects) {
        await setDoc(doc(db, 'users', uid, 'subjects', sub), { name: sub, userId: uid }, { merge: true });
      }
      await setDoc(doc(db, 'users', uid, 'settings', 'profile'), newSettings, { merge: true });
    } catch (error) {
      console.error("Sync error", error);
    }
  },

  logout: async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Firebase sign out error", error);
    }
    setStore({ isAuthenticated: false, userId: null });
    set('eduglass_auth', false);
  },

  subscribeToFirestore: (uid: string) => {
    const unsubNotes = onSnapshot(collection(db, 'users', uid, 'notes'), (snapshot) => {
      const notes = snapshot.docs.map(doc => doc.data() as Note);
      setStore({ notes });
      set('eduglass_notes', notes);
    });

    const unsubSubjects = onSnapshot(collection(db, 'users', uid, 'subjects'), (snapshot) => {
      const subjects = snapshot.docs.map(doc => doc.data().name as string);
      if (subjects.length > 0) {
        setStore({ subjects });
        set('eduglass_subjects', subjects);
      }
    });

    const unsubSettings = onSnapshot(doc(db, 'users', uid, 'settings', 'profile'), (docSnap) => {
      if (docSnap.exists()) {
        const settings = docSnap.data() as AppSettings;
        setStore({ settings });
        set('eduglass_settings', settings);
      }
    });

    return () => {
      unsubNotes();
      unsubSubjects();
      unsubSettings();
    };
  },

  init: async () => {
    if (getStore().isLoaded) return;

    const storedNotes = await get('eduglass_notes');
    const storedSubjects = await get('eduglass_subjects');
    const storedSettings = await get('eduglass_settings');
    const storedAuth = await get('eduglass_auth');

    let initialNotes = [];
    if (storedNotes) {
      initialNotes = storedNotes.filter((n: Note) => !n.title.toLowerCase().includes('yyf'));
      if (initialNotes.length !== storedNotes.length) {
        await set('eduglass_notes', initialNotes);
      }
    }

    let initialSubjects = storedSubjects || DEFAULT_SUBJECTS;
    if (initialSubjects) {
      const filteredSubjects = initialSubjects.filter((s: string) => !s.toLowerCase().includes('yyf'));
      if (filteredSubjects.length !== initialSubjects.length) {
        initialSubjects = filteredSubjects;
        await set('eduglass_subjects', initialSubjects);
      }
    }

    let initialSettings = DEFAULT_SETTINGS;
    if (storedSettings) {
      initialSettings = { ...DEFAULT_SETTINGS, ...storedSettings };
      const today = new Date().toISOString().split('T')[0];
      
      if (initialSettings.lastResetDate !== today) {
        initialSettings.focusTime = 0;
        initialSettings.lastResetDate = today;
      }

      const now = new Date();
      const dayOfWeek = now.getDay();
      const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const monday = new Date(now.setDate(diff)).toISOString().split('T')[0];
      
      if (initialSettings.lastWeeklyResetDate !== monday) {
        initialSettings.weeklyFocusTime = 0;
        initialSettings.lastWeeklyResetDate = monday;
      }

      if (JSON.stringify(initialSettings) !== JSON.stringify(storedSettings)) {
        await set('eduglass_settings', initialSettings);
      }
    }

    setStore({
      notes: initialNotes,
      subjects: initialSubjects,
      settings: initialSettings,
      isAuthenticated: storedAuth === true,
      isLoaded: true,
    });
  }
}));
