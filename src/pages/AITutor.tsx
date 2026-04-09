import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Image as ImageIcon, X, Bot, User, Loader2 } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';
import { useStore } from '../store/useStore';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // base64
}

export function AITutor() {
  const { settings } = useStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'model',
      text: "Hi! I'm your AI Tutor. Upload a photo of a problem or type your question, and I'll explain it step-by-step.",
    },
  ]);
  const [input, setInput] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setSelectedImages(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && selectedImages.length === 0) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      image: selectedImages.length > 0 ? selectedImages[0] : undefined, // Keep for backward compatibility if needed, but we'll use a new field for multiple
    };
    
    // Adding a new field to Message interface for multiple images
    (newMessage as any).images = selectedImages;

    setMessages((prev) => [...prev, newMessage]);
    setInput('');
    setSelectedImages([]);
    setIsLoading(true);

    try {
      const contents: any = { parts: [] };
      
      if ((newMessage as any).images && (newMessage as any).images.length > 0) {
        (newMessage as any).images.forEach((img: string) => {
          const base64Data = img.split(',')[1];
          const mimeType = img.match(/data:(.*?);/)?.[1] || 'image/jpeg';
          contents.parts.push({
            inlineData: {
              data: base64Data,
              mimeType,
            },
          });
        });
      }
      
      if (newMessage.text) {
        contents.parts.push({ text: newMessage.text + "\n\nPlease explain step-by-step." });
      } else if ((newMessage as any).images && (newMessage as any).images.length > 0) {
        contents.parts.push({ text: "Please solve the problem in these images step-by-step." });
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });
      const responseStream = await ai.models.generateContentStream({
        model: 'gemini-3-flash-preview',
        contents,
      });

      const newMsgId = (Date.now() + 1).toString();
      setMessages((prev) => [
        ...prev,
        {
          id: newMsgId,
          role: 'model',
          text: '',
        },
      ]);

      let fullText = '';
      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullText += chunk.text;
          setMessages((prev) => 
            prev.map((msg) => 
              msg.id === newMsgId ? { ...msg, text: fullText } : msg
            )
          );
        }
      }
    } catch (error) {
      console.error('AI Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: "Sorry, I encountered an error. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      <div className="p-4 border-b border-white/20 bg-white/10 backdrop-blur-md sticky top-0 z-10">
        <h1 className="text-2xl font-bold flex items-center">
          <Bot className="w-6 h-6 mr-2 text-blue-500" />
          AI Tutor
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-32">
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "flex w-full",
              msg.role === 'user' ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-3xl p-4 shadow-sm backdrop-blur-md",
                msg.role === 'user'
                  ? "bg-blue-500 text-white rounded-br-sm"
                  : "bg-white/80 dark:bg-gray-800/80 rounded-bl-sm border border-white/20"
              )}
              style={msg.role === 'user' ? { backgroundColor: settings?.accentColor } : {}}
            >
              {(msg as any).images && (msg as any).images.length > 0 && (
                <div className="grid grid-cols-1 gap-2 mb-3">
                  {(msg as any).images.map((img: string, idx: number) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`Uploaded ${idx}`}
                      className="max-w-full rounded-xl border border-white/20"
                    />
                  ))}
                </div>
              )}
              {!((msg as any).images) && msg.image && (
                <img
                  src={msg.image}
                  alt="Uploaded"
                  className="max-w-full rounded-xl mb-3 border border-white/20"
                />
              )}
              <div className={cn("prose prose-sm max-w-none", msg.role === 'user' ? "text-white prose-invert" : "dark:prose-invert")}>
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              </div>
            </div>
          </motion.div>
        ))}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="bg-white/80 dark:bg-gray-800/80 rounded-3xl rounded-bl-sm p-4 shadow-sm border border-white/20 flex items-center space-x-2">
              <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
              <span className="text-sm text-gray-500">Thinking...</span>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Input Area */}
      <div className="absolute bottom-4 left-4 right-4">
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-2">
          <AnimatePresence>
            {selectedImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2 p-1">
                {selectedImages.map((img, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="relative"
                  >
                    <img src={img} alt="Preview" className="h-16 w-16 object-cover rounded-xl border border-gray-200 dark:border-gray-700" />
                    <button
                      onClick={() => setSelectedImages(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
          
          <form onSubmit={handleSubmit} className="flex items-center space-x-2">
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleImageUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-gray-500"
            >
              <ImageIcon className="w-6 h-6" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 bg-transparent border-none focus:ring-0 px-2 py-3 text-base dark:text-white placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={!input.trim() && selectedImages.length === 0 || isLoading}
              className="p-3 rounded-full bg-blue-500 text-white shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-transform active:scale-95"
              style={{ backgroundColor: settings?.accentColor }}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
