import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, RefreshCcw, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { useStore } from '../store/useStore';

export function Trash() {
  const { notes, saveNotes, settings } = useStore();

  const deletedNotes = notes.filter((n) => n.isDeleted).sort((a, b) => b.date - a.date);

  const handleRecover = (id: string) => {
    saveNotes(notes.map((n) => (n.id === id ? { ...n, isDeleted: false } : n)));
  };

  const handlePermanentDelete = (id: string) => {
    saveNotes(notes.filter((n) => n.id !== id));
  };

  const [isConfirmingEmpty, setIsConfirmingEmpty] = useState(false);

  const handleEmptyTrash = () => {
    saveNotes(notes.filter((n) => !n.isDeleted));
    setIsConfirmingEmpty(false);
  };

  return (
    <div className="flex flex-col h-full p-4 relative">
      <div className="flex justify-between items-center mb-6 sticky top-0 z-10 bg-white/10 backdrop-blur-md pb-4 border-b border-white/20">
        <h1 className="text-2xl font-bold flex items-center text-red-500">
          <Trash2 className="w-6 h-6 mr-2" />
          Trash Bin
        </h1>
        {deletedNotes.length > 0 && (
          <button
            onClick={() => setIsConfirmingEmpty(true)}
            className="text-sm font-medium text-red-500 hover:text-red-600 px-4 py-2 rounded-full bg-red-100 dark:bg-red-900/30 transition-colors"
          >
            Empty Trash
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pb-20">
        {deletedNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <Trash2 className="w-16 h-16 mb-4 opacity-30" />
            <p>Trash is empty.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {deletedNotes.map((note) => (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-red-200/50 flex items-center justify-between"
              >
                <div className="flex-1 min-w-0 pr-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white truncate">{note.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Deleted on {format(note.date, 'MMM dd, yyyy')}
                  </p>
                  <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded-md">
                    {note.subject}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleRecover(note.id)}
                    className="p-2 rounded-full bg-green-100 text-green-600 hover:bg-green-200 transition-colors"
                    title="Recover"
                  >
                    <RefreshCcw className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handlePermanentDelete(note.id)}
                    className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                    title="Delete Permanently"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Empty Trash Confirmation Modal */}
      <AnimatePresence>
        {isConfirmingEmpty && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl"
            >
              <div className="flex items-center space-x-3 mb-4 text-red-500">
                <AlertTriangle className="w-8 h-8" />
                <h3 className="text-xl font-bold">Empty Trash?</h3>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Are you sure you want to permanently delete all items in the trash? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setIsConfirmingEmpty(false)}
                  className="flex-1 py-3 rounded-xl font-medium bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEmptyTrash}
                  className="flex-1 py-3 rounded-xl font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  Delete All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
