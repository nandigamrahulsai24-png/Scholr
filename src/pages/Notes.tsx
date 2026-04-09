import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Folder, FileText, Image as ImageIcon, Trash2, X, ChevronLeft, MessageCircle, Upload, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { useStore, Note } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export function Notes() {
  const { notes, saveNotes, subjects, saveSubjects, settings } = useStore();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  
  // Folder State
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  
  // Add Note State
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteDate, setNewNoteDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteType, setNewNoteType] = useState<'text' | 'image'>('text');
  
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Long press state
  const [subjectToDelete, setSubjectToDelete] = useState<string | null>(null);
  const pressTimer = useRef<NodeJS.Timeout | null>(null);

  const handlePointerDown = (sub: string) => {
    pressTimer.current = setTimeout(() => {
      setSubjectToDelete(sub);
    }, 600);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const activeNotes = useMemo(() => {
    return notes
      .filter((n) => !n.isDeleted)
      .filter((n) => (selectedSubject ? n.subject === selectedSubject : true))
      .filter((n) => n.title.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => b.date - a.date);
  }, [notes, selectedSubject, searchQuery]);

  const handleAddFolder = () => {
    if (newFolderName.trim() && !subjects.includes(newFolderName.trim())) {
      saveSubjects([...subjects, newFolderName.trim()]);
      setNewFolderName('');
      setIsAddingFolder(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setIsUploading(true);
    
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const isImage = file.type.startsWith('image/');
        const type: 'image' | 'text' = isImage ? 'image' : 'text';
        const title = file.name.split('.')[0];
        
        let content = '';
        
        if (isImage || file.type === 'application/pdf') {
          // Upload to Firebase Storage
          const fileRef = ref(storage, `notes/${Date.now()}_${file.name}`);
          await uploadBytes(fileRef, file);
          content = await getDownloadURL(fileRef);
        } else {
          // Read text files locally as before
          content = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsText(file);
          });
        }
        
        return {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          title: title,
          subject: selectedSubject || subjects[0],
          content: content,
          type: type,
          date: Date.now(),
          isDeleted: false,
        };
      });
      
      const newNotes = await Promise.all(uploadPromises);
      saveNotes((prev: Note[]) => [...prev, ...newNotes]);
      setIsAddingNote(false);
    } catch (error) {
      console.error("Error uploading files:", error);
      alert("Failed to upload file. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveNote = () => {
    if (!newNoteTitle.trim() || !newNoteContent) return;
    
    const newNote: Note = {
      id: Date.now().toString(),
      title: newNoteTitle,
      subject: selectedSubject || subjects[0],
      content: newNoteContent,
      type: newNoteType,
      date: new Date(newNoteDate).getTime(),
      isDeleted: false,
    };
    saveNotes([...notes, newNote]);
    setIsAddingNote(false);
    setNewNoteTitle('');
    setNewNoteContent('');
    setNewNoteDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const handleDelete = (id: string) => {
    saveNotes(notes.map(n => n.id === id ? { ...n, isDeleted: true } : n));
    setSelectedNote(null);
  };

  return (
    <div className="flex flex-col h-full relative p-4">
      {/* Header & Search */}
      <div className="sticky top-0 z-10 bg-[#F0F4F8]/80 dark:bg-[#0F172A]/80 backdrop-blur-md pb-4">
        <div className="flex items-center space-x-4 mb-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/90 dark:bg-gray-800/90 border border-white/50 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 outline-none backdrop-blur-sm transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-24">
        {!selectedSubject ? (
          /* Folders View */
          <div className="mt-2">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4 ml-1">Subjects</h2>
            <div className="grid grid-cols-2 gap-4">
              {subjects.map((sub) => (
                <motion.div
                  key={sub}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedSubject(sub)}
                  onPointerDown={() => handlePointerDown(sub)}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  onContextMenu={(e) => { e.preventDefault(); setSubjectToDelete(sub); }}
                  className="bg-white/90 dark:bg-gray-800/80 p-5 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none border border-white/50 dark:border-gray-700 cursor-pointer backdrop-blur-xl select-none"
                >
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-3">
                    <Folder className="w-6 h-6 text-blue-500" style={{ color: settings?.accentColor }} />
                  </div>
                  <h3 className="font-bold text-slate-800 dark:text-white mb-1 truncate">{sub}</h3>
                  <p className="text-xs text-gray-400 font-medium">
                    {notes.filter((n) => n.subject === sub && !n.isDeleted).length} files
                  </p>
                </motion.div>
              ))}
              
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsAddingFolder(true)}
                className="bg-white/50 dark:bg-gray-800/50 p-5 rounded-3xl border-2 border-dashed border-gray-300 dark:border-gray-600 flex flex-col items-center justify-center text-gray-500 cursor-pointer min-h-[140px]"
              >
                <Plus className="w-8 h-8 mb-2 text-gray-400" />
                <span className="font-medium text-sm">New Subject</span>
              </motion.div>
            </div>
          </div>
        ) : (
          /* Inside Subject View */
          <div className="mt-2">
            <div className="flex items-center mb-6">
              <button
                onClick={() => setSelectedSubject(null)}
                className="p-2 mr-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white truncate">{selectedSubject}</h2>
            </div>

            <div className="mb-6">
              <button
                onClick={() => setIsAddingNote(true)}
                className="w-full bg-blue-500 text-white py-3.5 rounded-2xl font-medium flex items-center justify-center shadow-lg shadow-blue-500/30 transition-transform active:scale-95"
                style={{ backgroundColor: settings?.accentColor }}
              >
                <Plus className="w-5 h-5 mr-2" /> Add Note
              </button>
            </div>

            {activeNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-gray-500 bg-white/50 dark:bg-gray-800/50 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700">
                <FileText className="w-12 h-12 mb-3 opacity-40" />
                <p className="text-sm font-medium">No notes yet.</p>
                <p className="text-xs opacity-70 mt-1">Tap 'Add Note' to create one.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {activeNotes.map((note) => (
                  <motion.div
                    key={note.id}
                    layoutId={note.id}
                    onClick={() => setSelectedNote(note)}
                    className="bg-white/90 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none border border-white/50 dark:border-gray-700 cursor-pointer hover:shadow-md transition-all group relative overflow-hidden"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="p-2.5 bg-gray-100 dark:bg-gray-700/50 rounded-xl">
                        {note.type === 'image' ? <ImageIcon className="w-5 h-5 text-blue-500" /> : <FileText className="w-5 h-5 text-orange-500" />}
                      </div>
                      <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(note.id);
                          }}
                          className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-white truncate mb-1">{note.title}</h3>
                    <p className="text-xs text-gray-400 font-medium">{format(note.date, 'MMM dd, yyyy')}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {subjectToDelete && (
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
              <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-white">Delete Subject?</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Are you sure you want to delete "{subjectToDelete}"? All notes inside will be moved to Trash.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setSubjectToDelete(null)}
                  className="flex-1 py-3 rounded-xl font-medium bg-gray-100 dark:bg-gray-700 text-slate-800 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    saveSubjects(subjects.filter(s => s !== subjectToDelete));
                    saveNotes(notes.map(n => n.subject === subjectToDelete ? { ...n, isDeleted: true } : n));
                    setSubjectToDelete(null);
                  }}
                  className="flex-1 py-3 rounded-xl font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {isAddingFolder && (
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
              <h3 className="text-xl font-bold mb-4 text-slate-800 dark:text-white">New Subject Folder</h3>
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g., Biology"
                className="w-full px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 border-none focus:ring-2 focus:ring-blue-500 mb-6 outline-none text-slate-800 dark:text-white"
                autoFocus
              />
              <div className="flex space-x-3">
                <button
                  onClick={() => setIsAddingFolder(false)}
                  className="flex-1 py-3 rounded-xl font-medium bg-gray-100 dark:bg-gray-700 text-slate-800 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddFolder}
                  disabled={!newFolderName.trim()}
                  className="flex-1 py-3 rounded-xl font-medium bg-blue-500 text-white disabled:opacity-50 transition-colors"
                  style={{ backgroundColor: settings?.accentColor }}
                >
                  Create
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Note Modal */}
      <AnimatePresence>
        {isAddingNote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-gray-800 rounded-3xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Add New Note</h3>
                <button onClick={() => setIsAddingNote(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1 ml-1">Title</label>
                  <input
                    type="text"
                    value={newNoteTitle}
                    onChange={(e) => setNewNoteTitle(e.target.value)}
                    placeholder="Note title..."
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1 ml-1">Date</label>
                  <input
                    type="date"
                    value={newNoteDate}
                    onChange={(e) => setNewNoteDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1 ml-1">Content / File</label>
                  {!newNoteContent ? (
                    <div 
                      onClick={() => !isUploading && fileInputRef.current?.click()}
                      className={cn(
                        "w-full p-8 rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-600 flex flex-col items-center justify-center text-gray-500 transition-colors",
                        isUploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30"
                      )}
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="w-8 h-8 mb-3 text-blue-500 animate-spin" />
                          <span className="font-medium">Uploading to Cloud...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-8 h-8 mb-3 text-blue-500" />
                          <span className="font-medium">Tap to upload photo or file</span>
                          <span className="text-xs mt-1 opacity-70">Supports images, text, PDF</span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                      {newNoteType === 'image' ? (
                        <img src={newNoteContent} alt="Preview" className="w-full h-48 object-cover" />
                      ) : (
                        <div className="p-4 h-48 overflow-y-auto text-sm text-slate-800 dark:text-gray-300 whitespace-pre-wrap">
                          {newNoteContent.substring(0, 300)}...
                        </div>
                      )}
                      <button 
                        onClick={() => { setNewNoteContent(''); setNewNoteTitle(''); }}
                        className="absolute top-2 right-2 p-2 bg-black/50 backdrop-blur-md text-white rounded-full hover:bg-black/70"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept="image/*,.txt,.pdf"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveNote}
                disabled={!newNoteTitle.trim() || !newNoteContent}
                className="w-full py-4 rounded-xl font-bold bg-blue-500 text-white disabled:opacity-50 transition-colors shadow-lg shadow-blue-500/30"
                style={{ backgroundColor: settings?.accentColor }}
              >
                Save Note
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Note Detail Modal */}
      <AnimatePresence>
        {selectedNote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex flex-col"
          >
            <div className="p-4 flex justify-between items-center bg-white/10 backdrop-blur-xl border-b border-white/20 pt-8">
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white truncate">{selectedNote.title}</h2>
                <p className="text-xs text-white/70 mt-0.5">{format(selectedNote.date, 'MMM dd, yyyy')}</p>
              </div>
              <button
                onClick={() => setSelectedNote(null)}
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors ml-4"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex items-center justify-center">
              {selectedNote.type === 'image' ? (
                <img src={selectedNote.content} alt={selectedNote.title} className="max-w-full max-h-full rounded-2xl shadow-2xl" />
              ) : (
                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl w-full max-w-2xl shadow-2xl whitespace-pre-wrap text-slate-800 dark:text-gray-200">
                  {selectedNote.content}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
