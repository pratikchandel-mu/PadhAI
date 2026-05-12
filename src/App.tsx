/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Menu, X, BookOpen, Sparkles, Trophy, Star, Github, Linkedin, 
  MessageSquare, BarChart3, Clock, ChevronRight, CreditCard, 
  Brain, User, Trash2, Moon, Sun, Volume2, Save, Send,
  Plus, Check, AlertCircle, ChevronLeft, RotateCcw, Home, Calendar, Lightbulb
} from 'lucide-react';

// --- Types ---
interface Flashcard {
  id: string;
  question: string;
  answer: string;
  difficulty: 'unrated' | 'easy' | 'medium' | 'hard';
  timesReviewed: number;
  lastReviewed: string | null;
}

interface Deck {
  id: string;
  name: string;
  subject: string;
  cards: Flashcard[];
  createdAt: string;
  masteryPercent: number;
}

interface Profile {
  name: string;
  geminiApiKey: string;
  isDarkMode: boolean;
  soundEnabled: boolean;
  streak: number;
  totalCardsStudied: number;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  userAnswer: string | null;
  timeSpent: number;
}

interface QuizResult {
  id: string;
  deckId: string;
  deckName: string;
  questions: QuizQuestion[];
  score: number;
  total: number;
  percentage: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  totalTime: number;
  date: string;
}

// --- Helpers ---
const STORAGE_KEYS = {
  DECKS: 'padhai_decks',
  PROFILE: 'padhai_profile',
  QUIZ_HISTORY: 'padhai_quiz_history',
  CHAT_HISTORY: 'padhai_chat_history',
};

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const subjects = ['General', 'Science', 'History', 'Math', 'Economics', 'Computer Science', 'Law', 'Other'];

export default function App() {
  // Navigation & Mode
  const [showApp, setShowApp] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'flashcards' | 'quiz' | 'tutor' | 'profile'>('home');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // App State
  const [decks, setDecks] = useState<Deck[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizResult[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [profile, setProfile] = useState<Profile>({
    name: 'Student',
    geminiApiKey: '',
    isDarkMode: false,
    soundEnabled: true,
    streak: 0,
    totalCardsStudied: 0
  });

  // Flashcards state
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);
  const [studySessionCards, setStudySessionCards] = useState<Flashcard[]>([]);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionSummary, setSessionSummary] = useState<{ easy: number, medium: number, hard: number } | null>(null);

  // Load persistence
  useEffect(() => {
    const savedDecks = localStorage.getItem(STORAGE_KEYS.DECKS);
    const savedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
    const savedQuizHistory = localStorage.getItem(STORAGE_KEYS.QUIZ_HISTORY);
    const savedChatHistory = localStorage.getItem(STORAGE_KEYS.CHAT_HISTORY);
    if (savedDecks) setDecks(JSON.parse(savedDecks));
    if (savedQuizHistory) setQuizHistory(JSON.parse(savedQuizHistory));
    if (savedChatHistory) setChatHistory(JSON.parse(savedChatHistory));
    if (savedProfile) {
      const p = JSON.parse(savedProfile);
      setProfile(p);
      if (p.isDarkMode) document.body.classList.add('dark-mode');
    }
  }, []);

  // Save persistence
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    localStorage.setItem(STORAGE_KEYS.QUIZ_HISTORY, JSON.stringify(quizHistory));
    localStorage.setItem(STORAGE_KEYS.CHAT_HISTORY, JSON.stringify(chatHistory.slice(-50)));
  }, [decks, profile, quizHistory, chatHistory]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // --- Logic Functions ---

  const generateFlashcardsFromText = (text: string, subject: string, count: number) => {
    setIsGenerating(true);
    
    // Simulate AI processing delay
    setTimeout(() => {
      const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
      const newCards: Flashcard[] = [];
      
      sentences.forEach(sentence => {
        const s = sentence.trim();
        if (s.length < 10) return;

        // Simple Rule Engine
        // 1. Definitions
        if (s.toLowerCase().includes(' is ') || s.toLowerCase().includes(' means ') || s.toLowerCase().includes(' refers to ')) {
          const parts = s.split(/ is | means | refers to /i);
          if (parts.length >= 2) {
            newCards.push({
              id: Math.random().toString(36).substr(2, 9),
              question: `What is ${parts[0].trim()}?`,
              answer: parts[1].trim(),
              difficulty: 'unrated',
              timesReviewed: 0,
              lastReviewed: null
            });
          }
        } 
        // 2. Numbers/Facts
        else if (/\d+/.test(s)) {
          newCards.push({
            id: Math.random().toString(36).substr(2, 9),
            question: `Explain the fact mentioning: ${s.match(/\d+/)?.[0]}`,
            answer: s,
            difficulty: 'unrated',
            timesReviewed: 0,
            lastReviewed: null
          });
        }
        // 3. General
        else {
          const words = s.split(' ');
          if (words.length > 5) {
            const index = Math.floor(words.length / 2);
            const answer = words[index];
            words[index] = "______";
            newCards.push({
              id: Math.random().toString(36).substr(2, 9),
              question: words.join(' '),
              answer: answer,
              difficulty: 'unrated',
              timesReviewed: 0,
              lastReviewed: null
            });
          }
        }
      });

      const limitedCards = newCards.slice(0, count);
      const newDeck: Deck = {
        id: Date.now().toString(),
        name: text.substring(0, 30) + (text.length > 30 ? '...' : ''),
        subject,
        cards: limitedCards,
        createdAt: new Date().toISOString(),
        masteryPercent: 0
      };

      if (limitedCards.length > 0) {
        setDecks([newDeck, ...decks]);
      }
      setIsGenerating(false);
    }, 1500);
  };

  const updateCardDifficulty = (cardId: string, diff: Flashcard['difficulty']) => {
    if (!activeDeck) return;
    
    const updatedCards = activeDeck.cards.map(c => {
      if (c.id === cardId) {
        return { 
          ...c, 
          difficulty: diff, 
          timesReviewed: c.timesReviewed + 1,
          lastReviewed: new Date().toISOString()
        };
      }
      return c;
    });

    const easyCount = updatedCards.filter(c => c.difficulty === 'easy').length;
    const mastery = Math.round((easyCount / updatedCards.length) * 100);

    const updatedDeck = { ...activeDeck, cards: updatedCards, masteryPercent: mastery };
    setDecks(decks.map(d => d.id === activeDeck.id ? updatedDeck : d));
    setActiveDeck(updatedDeck);
    
    setProfile(prev => ({ ...prev, totalCardsStudied: prev.totalCardsStudied + 1 }));

    // Auto-advance
    if (sessionIndex < studySessionCards.length - 1) {
      setTimeout(() => {
        setSessionIndex(sessionIndex + 1);
        setIsFlipped(false);
      }, 300);
    } else {
      // Session End
      const results = {
        easy: updatedCards.filter(c => c.difficulty === 'easy').length,
        medium: updatedCards.filter(c => c.difficulty === 'medium').length,
        hard: updatedCards.filter(c => c.difficulty === 'hard').length,
      };
      setSessionSummary(results);
    }
  };

  const startSession = (deck: Deck) => {
    setActiveDeck(deck);
    setStudySessionCards([...deck.cards].sort(() => Math.random() - 0.5));
    setSessionIndex(0);
    setIsFlipped(false);
    setSessionSummary(null);
  };

  const deleteDeck = (id: string) => {
    setDecks(decks.filter(d => d.id !== id));
  };

  const LandingPage = () => (
    <div className="min-h-screen bg-secondary text-white font-sans overflow-x-hidden">
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all ${isScrolled ? 'bg-secondary/80 backdrop-blur-md shadow-lg py-3' : 'bg-transparent py-5'}`}>
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo(0, 0)}>
            <span className="text-2xl">🎓</span>
            <span className="text-2xl font-display font-bold">PadhAI</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-white/70 hover:text-white text-sm transition-colors">Features</a>
            <a href="#how-it-works" className="text-white/70 hover:text-white text-sm transition-colors">How It Works</a>
            <a href="#testimonials" className="text-white/70 hover:text-white text-sm transition-colors">Testimonials</a>
          </div>
          <button 
            onClick={() => {
              setShowApp(true);
              document.body.classList.add('app-mode');
              window.scrollTo(0, 0);
            }}
            className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-full font-semibold shadow-lg shadow-primary/20 transition-all active:scale-95"
          >
            Launch PadhAI
          </button>
          <button className="md:hidden p-2" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative min-h-screen flex items-center hero-gradient pt-20">
        <div className="max-w-7xl mx-auto px-4 w-full grid md:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <h1 className="text-5xl md:text-7xl font-display font-bold mb-6">Study smarter, <br/><span className="text-primary italic">not harder.</span></h1>
            <p className="text-lg md:text-xl text-white/70 mb-10 max-w-lg leading-relaxed">AI-powered flashcards, mock tests, and a personal tutor that actually explains things. Paste your notes, and PadhAI does the rest.</p>
            <div className="flex gap-4">
              <button 
                onClick={() => { setShowApp(true); document.body.classList.add('app-mode'); window.scrollTo(0, 0); }} 
                className="bg-primary px-8 py-4 rounded-full font-bold text-lg shadow-xl shadow-primary/30 transition-all hover:scale-105 active:scale-95"
              >
                Start Studying
              </button>
              <a href="#how-it-works" className="border-2 border-white/20 px-8 py-4 rounded-full font-bold text-lg bg-white/5 backdrop-blur-sm transition-all hover:border-white/40">
                See How It Works
              </a>
            </div>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, rotate: -10 }} 
            whileInView={{ opacity: 1, scale: 1, rotate: 12 }} 
            viewport={{ once: true }}
            transition={{ duration: 1 }}
            className="flex justify-center relative items-center"
          >
             <div className="w-64 h-80 bg-primary/20 backdrop-blur-xl border-4 border-primary/40 rounded-r-[2.5rem] rounded-l-lg shadow-2xl relative">
                <motion.div 
                   animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }} 
                   transition={{ duration: 3, repeat: Infinity }}
                   className="absolute inset-0 flex items-center justify-center text-8xl drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                >
                  🧠
                </motion.div>
                <div className="absolute top-4 right-4 w-3 h-3 bg-accent rounded-full animate-pulse"></div>
             </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-24 bg-secondary">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">Powerful Features</h2>
            <p className="text-white/60 text-lg">Master your subjects with AI-driven efficiency.</p>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: '📇', title: 'Smart Flashcards', desc: 'Paste your notes, get instant flashcards. Flip, rate, repeat.' },
              { icon: '📝', title: 'Mock Quizzes', desc: 'AI generates MCQs from your material. Timed. Scored. No mercy.' },
              { icon: '💬', title: 'AI Tutor Chat', desc: 'Ask anything. Get explanations in plain language. Powered by Gemini.' },
              { icon: '📈', title: 'Progress Dashboard', desc: 'Track streaks, see weak areas, know exactly where you stand.' },
            ].map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="glass p-8 rounded-[2.5rem] hover:bg-white/10 transition-colors">
                <div className="text-4xl mb-6">{f.icon}</div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER placeholder for credit */}
      <footer className="py-12 border-t border-white/5 text-center text-white/30 text-xs">
        Built by Pratik Chandel • © 2026 PadhAI
      </footer>
    </div>
  );

  const DashboardTab = () => {
    const today = new Date();
    const curHour = today.getHours();
    const greeting = curHour < 12 ? 'Good Morning' : curHour < 17 ? 'Good Afternoon' : 'Good Evening';
    const formattedDate = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    // --- Data Calculators ---
    const getActivityData = () => {
      const activityDays: Record<string, { cards: number, quizzes: number }> = {};
      
      // Cards activity
      decks.forEach(deck => {
        deck.cards.forEach(card => {
          if (card.lastReviewed) {
            const dateKey = card.lastReviewed.split('T')[0];
            if (!activityDays[dateKey]) activityDays[dateKey] = { cards: 0, quizzes: 0 };
            activityDays[dateKey].cards += 1;
          }
        });
      });

      // Quiz activity
      quizHistory.forEach(quiz => {
        const dateKey = quiz.date.split('T')[0];
        if (!activityDays[dateKey]) activityDays[dateKey] = { cards: 0, quizzes: 0 };
        activityDays[dateKey].quizzes += 1;
      });

      return activityDays;
    };

    const activityData = getActivityData();

    // Streak calculation
    const calculateStreak = () => {
      let streak = 0;
      const checkDate = new Date();
      while (true) {
        const dateKey = checkDate.toISOString().split('T')[0];
        if (activityData[dateKey]) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          // If it's today and no activity yet, streak still counts from yesterday
          if (streak === 0) {
             const yest = new Date();
             yest.setDate(yest.getDate() - 1);
             const yestKey = yest.toISOString().split('T')[0];
             if (!activityData[yestKey]) return 0;
             // Continue from yesterday
             checkDate.setDate(checkDate.getDate() - 1);
             streak = 0; // Will be incremented in next loop or return yest streak
             continue; // Check yesterday
          }
          break;
        }
      }
      return streak;
    };

    // Correcting streak logic slightly for a simpler approach
    const getStreakDetailed = () => {
      let streak = 0;
      let curr = new Date();
      // If no activity today, check if there was activity yesterday to keep it alive
      const todayKey = curr.toISOString().split('T')[0];
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const yestKey = yest.toISOString().split('T')[0];
      
      if (!activityData[todayKey] && !activityData[yestKey]) return 0;

      let checkDate = activityData[todayKey] ? curr : yest;
      while (activityData[checkDate.toISOString().split('T')[0]]) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
      return streak;
    };

    const streakCount = getStreakDetailed();
    const cardsToday = activityData[today.toISOString().split('T')[0]]?.cards || 0;
    const quizzesToday = activityData[today.toISOString().split('T')[0]]?.quizzes || 0;
    const avgMastery = decks.length > 0 ? Math.round(decks.reduce((acc, d) => acc + d.masteryPercent, 0) / decks.length) : 0;

    // Weekly Chart Data
    const getWeeklyData = () => {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        const dayData = activityData[key] || { cards: 0, quizzes: 0 };
        days.push({
          label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
          value: dayData.cards + (dayData.quizzes * 10), // Weight quizzes more for visual height
          isToday: i === 0,
          raw: dayData
        });
      }
      return days;
    };
    const weeklyChart = getWeeklyData();

    // Heatmap data
    const getHeatmap = () => {
      const days = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        const data = activityData[key];
        let intensity = 0;
        if (data) {
          const score = data.cards + (data.quizzes * 10);
          if (score > 15) intensity = 3;
          else if (score > 5) intensity = 2;
          else intensity = 1;
        }
        days.push({ date: key, intensity, data });
      }
      return days;
    };

    // Insights
    const getInsights = () => {
      const insights = [];
      const hardCardsCount = decks.reduce((acc, d) => acc + d.cards.filter(c => c.difficulty === 'hard').length, 0);
      
      if (hardCardsCount > 0) {
        insights.push({ icon: '🎯', text: `You have ${hardCardsCount} cards marked as difficult. A Smart Study session could help!` });
      }
      if (streakCount >= 3) {
        insights.push({ icon: '🔥', text: `You're on a ${streakCount} day streak! Consistency is the key to mastery.` });
      } else if (streakCount === 0) {
        insights.push({ icon: '🌱', text: "Start your study streak today! Even 5 minutes makes a big difference." });
      }
      
      const highMasteryDeck = decks.find(d => d.masteryPercent > 85);
      if (highMasteryDeck) {
        insights.push({ icon: '🎓', text: `You've almost mastered ${highMasteryDeck.name}! Why not try a quiz to be sure?` });
      }

      if (insights.length === 0) {
         insights.push({ icon: '✨', text: "Welcome to PadhAI! Start by creating decks or asking Guru a question." });
      }

      return insights.slice(0, 3);
    };

    return (
      <div className="p-6 pb-28 max-w-2xl mx-auto space-y-8">
        {/* Header Section */}
        <section className="space-y-1">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="text-2xl font-display font-bold text-gray-800">{greeting}, {profile.name}!</h2>
            <p className="text-sm text-gray-400 font-medium">{formattedDate}</p>
          </motion.div>
          {streakCount > 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-4 bg-orange-50 text-orange-600 px-4 py-2 rounded-full inline-flex items-center gap-2 font-bold text-sm border border-orange-100 shadow-sm shadow-orange-100/50">
              <span>🔥</span> {streakCount} Day Streak!
            </motion.div>
          )}
        </section>

        {/* Daily Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: '📇', label: 'Cards Today', value: cardsToday, sub: 'Study' },
            { icon: '🧠', label: 'Quizzes', value: quizzesToday, sub: 'Taken' },
            { icon: '⭐', label: 'Mastery', value: `${avgMastery}%`, sub: 'Average' },
            { icon: '🔥', label: 'Streak', value: streakCount, sub: 'Days' }
          ].map((stat, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: i * 0.1 }}
              className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center"
            >
              <div className="text-2xl mb-2">{stat.icon}</div>
              <div className="text-xl font-bold text-gray-800">{stat.value}</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</div>
            </motion.div>
          ))}
        </section>

        {/* Weekly Activity Chart */}
        <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold">Weekly Activity</h3>
            <span className="text-xs font-bold text-primary bg-primary/5 px-3 py-1 rounded-full uppercase tracking-tighter">This Week</span>
          </div>
          <div className="flex items-end justify-between h-32 px-2">
            {weeklyChart.map((day, i) => {
              const maxHeight = 100;
              const height = day.value === 0 ? 4 : Math.min((day.value / 30) * maxHeight, maxHeight);
              return (
                <div key={i} className="flex flex-col items-center gap-2 flex-1 group">
                  <div className="relative w-full flex justify-center">
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${height}px` }}
                      className={`w-3 rounded-full transition-all ${day.isToday ? 'bg-primary ring-4 ring-primary/10' : 'bg-primary/20 group-hover:bg-primary/40'}`}
                    />
                    <div className="absolute -top-8 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {day.raw.cards} cards, {day.raw.quizzes} quizzes
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold ${day.isToday ? 'text-primary' : 'text-gray-400'}`}>{day.label}</span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-400 text-center font-medium italic">
            You studied {weeklyChart.reduce((acc, d) => acc + d.raw.cards, 0)} cards and took {weeklyChart.reduce((acc, d) => acc + d.raw.quizzes, 0)} quizzes this week.
          </p>
        </section>

        {/* Deck Mastery Overview */}
        <section className="space-y-4">
          <h3 className="text-lg font-display font-bold px-2">Your Progress</h3>
          <div className="space-y-3">
             {decks.length === 0 ? (
               <div className="bg-white/50 border-2 border-dashed border-gray-200 rounded-3xl p-8 text-center">
                 <p className="text-gray-400 text-sm">Create your first deck to track mastery!</p>
               </div>
             ) : (
               [...decks].sort((a,b) => a.masteryPercent - b.masteryPercent).map(deck => (
                <div key={deck.id} className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                       <span className="text-sm font-bold text-gray-800">{deck.name}</span>
                       <span className="bg-primary/10 text-primary text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">{deck.subject}</span>
                    </div>
                    <span className="text-xs font-bold text-gray-400">{deck.masteryPercent}% mastered</span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full flex overflow-hidden">
                    <div style={{ width: `${(deck.cards.filter(c => c.difficulty === 'easy').length / deck.cards.length) * 100}%` }} className="bg-green-500 h-full" />
                    <div style={{ width: `${(deck.cards.filter(c => c.difficulty === 'medium').length / deck.cards.length) * 100}%` }} className="bg-orange-500 h-full" />
                    <div style={{ width: `${(deck.cards.filter(c => c.difficulty === 'hard').length / deck.cards.length) * 100}%` }} className="bg-red-500 h-full" />
                  </div>
                </div>
               ))
             )}
          </div>
        </section>

        {/* Calendar Heatmap */}
        <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-bold">Study Calendar</h3>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Last 30 Days</p>
          </div>
          <div className="grid grid-cols-6 md:grid-cols-10 gap-2">
            {getHeatmap().map((day, i) => (
              <div 
                key={i} 
                className={`aspect-square rounded-lg transition-all relative group cursor-help ${
                  day.intensity === 3 ? 'bg-primary shadow-lg shadow-primary/20' : 
                  day.intensity === 2 ? 'bg-primary/50' : 
                  day.intensity === 1 ? 'bg-primary/20' : 'bg-gray-100'
                }`}
              >
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                    {new Date(day.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}: {day.data?.cards || 0} cards
                  </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-6 justify-center">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Less</span>
            <div className="w-3 h-3 rounded bg-gray-100" />
            <div className="w-3 h-3 rounded bg-primary/20" />
            <div className="w-3 h-3 rounded bg-primary/50" />
            <div className="w-3 h-3 rounded bg-primary" />
            <span className="text-[10px] font-bold text-gray-400 uppercase">More</span>
          </div>
        </section>

        {/* Smart Insights */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-2">
            <Lightbulb size={20} className="text-yellow-500 fill-yellow-500/20" />
            <h3 className="text-lg font-display font-bold">Insights</h3>
          </div>
          <div className="space-y-3">
             {getInsights().map((insight, i) => (
               <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + (i*0.1) }} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex gap-4 items-center">
                 <div className="text-2xl">{insight.icon}</div>
                 <p className="text-sm text-gray-600 leading-relaxed">{insight.text}</p>
               </motion.div>
             ))}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="space-y-4">
           <h3 className="text-lg font-display font-bold px-2">Recent Activity</h3>
           <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-gray-100">
             {quizHistory.length === 0 && decks.length === 0 ? (
               <div className="p-8 text-center text-gray-400 text-sm">No activity recorded yet. Time to study!</div>
             ) : (
               <div className="divide-y divide-gray-50">
                 {/* Combining and sorting some activities */}
                 {[
                   ...quizHistory.map(q => ({ type: 'quiz', title: `Quiz: ${q.percentage}% in ${q.deckName}`, date: q.date, icon: '🧠' })),
                   ...decks.slice(0, 5).map(d => ({ type: 'deck', title: `Created deck: ${d.name}`, date: d.createdAt, icon: '📇' }))
                 ].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5).map((act, i) => (
                   <div key={i} className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                     <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-lg">{act.icon}</div>
                     <div>
                       <p className="text-sm font-bold text-gray-800">{act.title}</p>
                       <p className="text-[10px] text-gray-400 font-bold uppercase">{new Date(act.date).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                     </div>
                   </div>
                 ))}
               </div>
             )}
           </div>
        </section>

        {/* Quick Actions */}
        <section className="flex gap-4">
          <button onClick={() => setActiveTab('flashcards')} className="flex-1 bg-primary text-white p-4 rounded-3xl flex flex-col items-center gap-2 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95">
             <Plus size={24} />
             <span className="text-[10px] font-bold uppercase tracking-widest">New Deck</span>
          </button>
          <button onClick={() => setActiveTab('quiz')} className="flex-1 bg-cyan-500 text-white p-4 rounded-3xl flex flex-col items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all hover:scale-105 active:scale-95">
             <Brain size={24} />
             <span className="text-[10px] font-bold uppercase tracking-widest">Take Quiz</span>
          </button>
          <button onClick={() => setActiveTab('tutor')} className="flex-1 bg-indigo-500 text-white p-4 rounded-3xl flex flex-col items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all hover:scale-105 active:scale-95">
             <MessageSquare size={24} />
             <span className="text-[10px] font-bold uppercase tracking-widest">Ask Guru</span>
          </button>
        </section>
      </div>
    );
  };


  const FlashcardsTab = () => {
    const [inputText, setInputText] = useState('');
    const [selectedCount, setSelectedCount] = useState(10);
    const [selectedSubject, setSelectedSubject] = useState('General');

    if (activeDeck && studySessionCards.length > 0) {
      if (sessionSummary) {
        return (
          <div className="p-6 max-w-lg mx-auto">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-[2rem] p-8 shadow-xl text-center">
              <div className="text-6xl mb-6">📊</div>
              <h2 className="text-3xl font-display font-bold mb-2">Session Complete!</h2>
              <p className="text-gray-500 mb-8">You studied {studySessionCards.length} cards from {activeDeck.name}</p>
              
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-green-50 p-4 rounded-2xl">
                  <div className="text-2xl font-bold text-green-600">{sessionSummary.easy}</div>
                  <div className="text-xs text-green-700">Easy</div>
                </div>
                <div className="bg-orange-50 p-4 rounded-2xl">
                  <div className="text-2xl font-bold text-orange-600">{sessionSummary.medium}</div>
                  <div className="text-xs text-orange-700">Medium</div>
                </div>
                <div className="bg-red-50 p-4 rounded-2xl">
                  <div className="text-2xl font-bold text-red-600">{sessionSummary.hard}</div>
                  <div className="text-xs text-red-700">Hard</div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => startSession(activeDeck)} 
                  className="bg-primary text-white py-4 rounded-2xl font-bold"
                >
                  Study Again
                </button>
                <button 
                  onClick={() => { setActiveDeck(null); setSessionSummary(null); }} 
                  className="bg-gray-100 text-gray-700 py-4 rounded-2xl font-bold"
                >
                  Back to Decks
                </button>
              </div>
            </motion.div>
          </div>
        );
      }

      const currentCard = studySessionCards[sessionIndex];
      return (
        <div className="p-6 flex flex-col items-center gap-8 pb-32">
          <div className="w-full flex items-center justify-between">
            <button onClick={() => setActiveDeck(null)} className="p-2 bg-gray-100 rounded-full"><ChevronLeft size={20}/></button>
            <span className="text-sm font-bold text-gray-400">Card {sessionIndex + 1} of {studySessionCards.length}</span>
            <div className="w-10"></div>
          </div>

          <div 
            className="perspective-1000 w-full max-w-sm h-72 cursor-pointer"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <motion.div 
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="w-full h-full preserve-3d relative"
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden bg-white rounded-[2rem] p-8 shadow-xl flex flex-col items-center justify-center text-center border-t-8 border-primary">
                <p className="text-xl font-medium leading-relaxed">{currentCard.question}</p>
                <p className="absolute bottom-6 text-xs text-gray-400 font-bold tracking-widest uppercase">Tap to flip</p>
              </div>
              {/* Back */}
              <div className="absolute inset-0 backface-hidden bg-green-50 rounded-[2rem] p-8 shadow-xl flex items-center justify-center text-center rotate-y-180">
                <p className="text-xl font-bold text-green-800 leading-relaxed">{currentCard.answer}</p>
              </div>
            </motion.div>
          </div>

          {isFlipped && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-3 gap-4 w-full max-w-sm">
              <button 
                onClick={(e) => { e.stopPropagation(); updateCardDifficulty(currentCard.id, 'hard'); }}
                className="bg-red-500 text-white p-4 rounded-2xl flex flex-col items-center gap-1 shadow-lg"
              >
                <X size={20}/> <span className="text-xs font-bold">Nope</span>
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); updateCardDifficulty(currentCard.id, 'medium'); }}
                className="bg-orange-500 text-white p-4 rounded-2xl flex flex-col items-center gap-1 shadow-lg"
              >
                <RotateCcw size={20}/> <span className="text-xs font-bold">Kinda</span>
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); updateCardDifficulty(currentCard.id, 'easy'); }}
                className="bg-green-500 text-white p-4 rounded-2xl flex flex-col items-center gap-1 shadow-lg"
              >
                <Check size={20}/> <span className="text-xs font-bold">Got it</span>
              </button>
            </motion.div>
          )}
        </div>
      );
    }

    return (
      <div className="p-6 pb-28 max-w-2xl mx-auto space-y-8">
        {/* Input area */}
        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <textarea 
            placeholder="Paste your notes, textbook chapter, or any study material here..."
            className="w-full h-40 bg-gray-50 rounded-2xl p-4 text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            maxLength={5000}
          />
          <div className="flex justify-between items-center mt-3 text-xs font-bold text-gray-400">
            <span>{inputText.length} / 5000 characters</span>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Subject</p>
              <select 
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm font-semibold"
              >
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Cards count</p>
              <div className="flex gap-3">
                {[5, 10, 15, 20].map(n => (
                  <button 
                    key={n}
                    onClick={() => setSelectedCount(n)}
                    className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${selectedCount === n ? 'bg-primary text-white shadow-lg' : 'bg-gray-100 text-gray-500'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={() => generateFlashcardsFromText(inputText, selectedSubject, selectedCount)}
              disabled={inputText.length < 50 || isGenerating}
              className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold py-4 rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  Processing...
                </>
              ) : 'Generate Flashcards'}
            </button>
          </div>
        </div>

        {/* Decks Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-display font-bold">Your Decks ({decks.length})</h3>
            {decks.length > 0 && (
              <button 
                onClick={() => {
                  const hardCards = decks.flatMap(d => d.cards.filter(c => c.difficulty !== 'easy'));
                  if (hardCards.length > 0) {
                    setStudySessionCards(hardCards.sort(() => Math.random() - 0.5));
                    setActiveDeck({ id: 'smart', name: 'Smart Study', cards: hardCards, subject: 'Review', masteryPercent: 0, createdAt: '' });
                    setSessionIndex(0);
                    setSessionSummary(null);
                  }
                }}
                className="text-primary text-sm font-bold flex items-center gap-1"
              >
                <Sparkles size={16}/> Smart Study
              </button>
            )}
          </div>

          {decks.length === 0 ? (
            <div className="bg-white/50 border-2 border-dashed border-gray-200 rounded-[2rem] p-12 text-center">
              <div className="text-5xl mb-4 opacity-50">📂</div>
              <p className="text-gray-400 font-medium">No decks yet. Paste some notes above to create your first one!</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {decks.map(deck => (
                <motion.div 
                  key={deck.id}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center justify-between group relative overflow-hidden"
                >
                  <div className="flex-1 cursor-pointer" onClick={() => startSession(deck)}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="bg-primary/10 text-primary text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">{deck.subject}</span>
                      <span className="text-xs text-gray-400 font-medium">{new Date(deck.createdAt).toLocaleDateString()}</span>
                    </div>
                    <h4 className="font-bold text-lg mb-3 line-clamp-1">{deck.name}</h4>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${deck.masteryPercent}%` }} className="h-full bg-green-500" />
                      </div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase">{deck.cards.length} cards</span>
                    </div>
                  </div>
                  <button onClick={() => deleteDeck(deck.id)} className="ml-4 p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={18}/>
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const ProfileTab = () => {
    return (
      <div className="p-6 pb-28 max-w-xl mx-auto space-y-6">
        <div className="bg-white rounded-[2rem] p-8 shadow-sm text-center">
          <div className="w-24 h-24 bg-primary text-white rounded-full flex items-center justify-center text-4xl font-display font-bold mx-auto mb-4">
            {profile.name[0]}
          </div>
          <input 
            type="text" 
            value={profile.name}
            onChange={(e) => setProfile({...profile, name: e.target.value})}
            className="text-2xl font-display font-bold text-center border-none focus:ring-0 w-full"
          />
          <p className="text-gray-400 font-medium">Student</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-3xl p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-primary">{decks.length}</p>
            <p className="text-[10px] text-gray-400 uppercase font-bold">Decks</p>
          </div>
          <div className="bg-white rounded-3xl p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-primary">{profile.totalCardsStudied}</p>
            <p className="text-[10px] text-gray-400 uppercase font-bold">Studied</p>
          </div>
          <div className="bg-white rounded-3xl p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-primary">{profile.streak}d</p>
            <p className="text-[10px] text-gray-400 uppercase font-bold">Streak</p>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] p-1 shadow-sm px-6 py-4 space-y-6">
          <div>
             <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Gemini API Key</label>
             <div className="flex gap-2">
                <div className="relative flex-1">
                  <input 
                    type="password" 
                    placeholder="Paste your key here..."
                    className="w-full bg-gray-50 border-none rounded-xl p-3 pr-10 text-sm"
                    value={profile.geminiApiKey}
                    onChange={(e) => setProfile({...profile, geminiApiKey: e.target.value})}
                  />
                  {profile.geminiApiKey && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500">
                      <Check size={16} />
                    </div>
                  )}
                </div>
                <button 
                  onClick={async () => {
                    if (!profile.geminiApiKey) return;
                    try {
                      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${profile.geminiApiKey}`, {
                        method: 'POST',
                        body: JSON.stringify({ contents: [{ parts: [{ text: "Hello, respond with just 'Connected successfully!'" }] }] })
                      });
                      const data = await res.json();
                      if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
                        alert('✅ Key is valid: ' + data.candidates[0].content.parts[0].text);
                      } else {
                        alert('❌ Invalid key or API error. Please check your key.');
                      }
                    } catch (e) {
                      alert('❌ Connection failed. Check your internet or API key.');
                    }
                  }}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-4 rounded-xl text-xs font-bold transition-colors"
                >
                  Test
                </button>
             </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-xl text-gray-600"><Moon size={18}/></div>
              <span className="font-bold">Dark Mode</span>
            </div>
            <button 
              onClick={() => {
                const next = !profile.isDarkMode;
                setProfile({...profile, isDarkMode: next});
                document.body.classList.toggle('dark-mode', next);
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${profile.isDarkMode ? 'bg-primary' : 'bg-gray-200'}`}
            >
              <motion.div animate={{ x: profile.isDarkMode ? 24 : 0 }} className="absolute m-1 w-4 h-4 bg-white rounded-full shadow-sm" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-xl text-gray-600"><Volume2 size={18}/></div>
              <span className="font-bold">Sound Effects</span>
            </div>
            <button 
              onClick={() => setProfile({...profile, soundEnabled: !profile.soundEnabled})}
              className={`w-12 h-6 rounded-full transition-colors relative ${profile.soundEnabled ? 'bg-primary' : 'bg-gray-200'}`}
            >
              <motion.div animate={{ x: profile.soundEnabled ? 24 : 0 }} className="absolute m-1 w-4 h-4 bg-white rounded-full shadow-sm" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] p-6 shadow-sm text-center">
          <p className="text-xs text-gray-400 font-bold mb-4">Built at Masters' Union Workshop</p>
          <button 
            onClick={() => {
              if (confirm('Are you sure you want to delete all decks and reset profile?')) {
                localStorage.clear();
                window.location.reload();
              }
            }}
            className="text-red-500 font-bold text-sm bg-red-50 px-6 py-3 rounded-xl transition-all"
          >
            Reset All Data
          </button>
        </div>
      </div>
    );
  };


  const TutorTab = () => {
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, [chatHistory, isThinking]);

    const sendMessage = async (text: string) => {
      if (!text.trim() || isThinking) return;
      if (!profile.geminiApiKey) {
        alert('Please add your Gemini API key in the Profile tab to use the AI Tutor.');
        return;
      }

      const userMsg: ChatMessage = {
        role: 'user',
        content: text,
        timestamp: new Date().toISOString()
      };

      setChatHistory(prev => [...prev, userMsg]);
      setInput('');
      setIsThinking(true);

      try {
        // System Prompt & Context
        const systemPrompt = `You are PadhAI Guru, a friendly and knowledgeable AI study buddy inside the PadhAI study app. 
        Your personality is warm, encouraging, and relatable. You explain things using real-world analogies and examples from everyday life.
        Rules:
        - Explain concepts in simple, clear language. No jargon unless asked.
        - Use analogies from daily life (chai stalls, cricket, Instagram, Uber, etc.)
        - Keep responses under 200 words unless the student asks for detail
        - Use emojis occasionally to keep it friendly
        - If asked about something outside academics, be helpful but gently redirect to studying
        - When the student is struggling, be encouraging but honest
        - If asked to create flashcards, format them as numbered pairs: Q1: ... A1: ...
        - Personalize responses using the student's data provided below`;

        const context = `STUDENT'S APP DATA:
        Name: ${profile.name}
        Flashcard Decks: ${decks.map(d => `${d.name} (${d.cards.length} cards, ${d.masteryPercent}% mastered)`).join(', ')}
        Recent Quiz Scores: ${quizHistory.slice(0, 3).map(q => `${q.deckName}: ${q.percentage}%`).join(', ')}
        Weak Areas: ${decks.flatMap(d => d.cards.filter(c => c.difficulty === 'hard' || c.difficulty === 'unrated').slice(0, 5).map(c => c.question)).join(', ')}
        Study Streak: ${profile.streak} days
        Total Cards Studied: ${profile.totalCardsStudied}`;

        const fullPrompt = `${systemPrompt}\n\nCONTEXT:\n${context}\n\nUSER: ${text}`;

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${profile.geminiApiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: fullPrompt }] }]
          })
        });

        const data = await res.json();
        const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Guru is having a bit of a brain fog... try again?";

        const aiMsg: ChatMessage = {
          role: 'assistant',
          content: aiText,
          timestamp: new Date().toISOString()
        };

        // Artificial delay for "thinking" feel
        setTimeout(() => {
          setChatHistory(prev => [...prev, aiMsg]);
          setIsThinking(false);
        }, 800);

      } catch (error) {
        setIsThinking(false);
        alert('Chat failed. Please check your API key.');
      }
    };

    const renderMessage = (msg: ChatMessage) => {
      const isGuru = msg.role === 'assistant';
      
      // Simple markdown-ish formatter
      const formatContent = (content: string) => {
        let text = content;
        // Bold
        text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Italic
        text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // Lists
        text = text.replace(/^- (.*)/gm, '• $1');
        // Q&A Flashcard detection
        const flashcardMatch = text.match(/Q\d+:\s*(.*?)\s*A\d+:\s*(.*)/i);
        
        if (flashcardMatch) {
          return (
            <div className="space-y-4">
              <p dangerouslySetInnerHTML={{ __html: text }} />
              <div className="bg-white/50 border border-primary/20 rounded-2xl p-4 mt-2">
                <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1 italic">Suggested Card</p>
                <p className="font-bold text-sm">Q: {flashcardMatch[1]}</p>
                <p className="text-sm text-gray-600 mt-2">A: {flashcardMatch[2]}</p>
              </div>
            </div>
          );
        }

        return <p className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: text }} />;
      };

      return (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex flex-col ${isGuru ? 'items-start' : 'items-end'} mb-6`}
        >
          <div className={`max-w-[85%] p-4 rounded-3xl ${isGuru ? 'bg-primary/10 text-gray-800 rounded-bl-none' : 'bg-primary text-white rounded-br-none'}`}>
            {formatContent(msg.content)}
          </div>
          <span className="text-[10px] text-gray-400 mt-1 px-2">
            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </motion.div>
      );
    };

    return (
      <div className="flex flex-col h-[calc(100vh-140px)] md:h-[80vh] max-w-3xl mx-auto px-4">
        {/* Guru Header */}
        <div className="bg-white rounded-3xl p-4 shadow-sm mb-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-2xl">🎓</div>
          <div>
            <h3 className="font-display font-bold">PadhAI Guru</h3>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Your AI Study Buddy</p>
          </div>
          <div className="ml-auto">
             <button onClick={() => setChatHistory([])} className="p-2 text-gray-300 hover:text-red-400"><Trash2 size={18}/></button>
          </div>
        </div>

        {/* Chat Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-2 space-y-2 scrollbar-none"
        >
          {chatHistory.length === 0 && (
            <div className="py-8 text-center space-y-6">
              <div className="text-5xl">👋</div>
              <h2 className="text-2xl font-display font-bold">Hey {profile.name}!</h2>
              <p className="text-gray-400 max-w-xs mx-auto">I'm PadhAI Guru. I can explain concepts, help you memorize, or summarize notes. Try one of these:</p>
              <div className="grid grid-cols-1 gap-2 max-w-xs mx-auto">
                {["Explain photosynthesis like I'm 5", "Give me study tips for Math", "How to remember dates in History?"].map(q => (
                  <button key={q} onClick={() => sendMessage(q)} className="text-xs font-bold text-primary bg-primary/5 p-3 rounded-xl hover:bg-primary/10">{q}</button>
                ))}
              </div>
            </div>
          )}

          {chatHistory.map((msg, i) => (
            <div key={i}>{renderMessage(msg)}</div>
          ))}

          {isThinking && (
            <div className="flex items-start mb-6">
              <div className="bg-primary/10 p-4 rounded-3xl rounded-bl-none flex gap-1">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-1.5 h-1.5 bg-primary rounded-full" />
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.1 }} className="w-1.5 h-1.5 bg-primary rounded-full" />
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-primary rounded-full" />
              </div>
            </div>
          )}
        </div>

        {/* Floating Actions */}
        <div className="flex gap-2 overflow-x-auto py-3 no-scrollbar shrink-0">
          {[
            "Explain a concept", "Summarize notes", "Study tips", "Quiz prep"
          ].map(chip => (
            <button 
              key={chip}
              onClick={() => setInput(prev => prev + chip)}
              className="whitespace-nowrap px-4 py-2 bg-white border border-gray-100 rounded-full text-xs font-bold text-gray-500 hover:border-primary transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="pb-4 shrink-0">
          {profile.geminiApiKey ? (
            <div className="bg-white rounded-2xl p-2 shadow-xl border border-gray-100 flex items-center gap-2">
              <input 
                type="text" 
                placeholder="Ask Guru anything..."
                className="flex-1 bg-transparent border-none focus:ring-0 px-3 text-sm"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage(input)}
              />
              <button 
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isThinking}
                className="w-10 h-10 bg-primary text-white rounded-xl flex items-center justify-center hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95"
              >
                <Send size={18}/>
              </button>
            </div>
          ) : (
             <button 
               onClick={() => setActiveTab('profile')}
               className="w-full bg-orange-50 text-orange-600 p-4 rounded-2xl text-xs font-bold border border-orange-100"
             >
               Add Gemini API key in Profile to start chatting!
             </button>
          )}
        </div>
      </div>
    );
  };

  const QuizTab = () => {
    const [quizState, setQuizState] = useState<'home' | 'config' | 'playing' | 'results'>('home');
    const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
    const [quizConfig, setQuizConfig] = useState({
      count: 10,
      timePerQuestion: 30,
      difficulty: 'all' as 'all' | 'hard' | 'medhard',
      shuffle: true,
      instantFeedback: true
    });
    
    const [currentQuestions, setCurrentQuestions] = useState<QuizQuestion[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(30);
    const [score, setScore] = useState(0);
    const [isAnswering, setIsAnswering] = useState(false);
    const [quizStartTime, setQuizStartTime] = useState(0);
    const [lastQuizResult, setLastQuizResult] = useState<QuizResult | null>(null);
    const [selectedPastQuiz, setSelectedPastQuiz] = useState<QuizResult | null>(null);

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const selectedDeck = decks.find(d => d.id === selectedDeckId);

    const startQuiz = () => {
      if (!selectedDeck) return;

      let sourceCards = [...selectedDeck.cards];
      if (quizConfig.difficulty === 'hard') {
        sourceCards = sourceCards.filter(c => c.difficulty === 'hard');
      } else if (quizConfig.difficulty === 'medhard') {
        sourceCards = sourceCards.filter(c => c.difficulty === 'hard' || c.difficulty === 'medium');
      }

      if (quizConfig.shuffle) {
        sourceCards.sort(() => Math.random() - 0.5);
      }

      const count = Math.min(quizConfig.count === -1 ? sourceCards.length : quizConfig.count, sourceCards.length);
      const quizQuestions: QuizQuestion[] = sourceCards.slice(0, count).map(card => {
        // Distractor generation
        let distractors: string[] = [];
        const otherCards = selectedDeck.cards.filter(c => c.id !== card.id);
        
        if (otherCards.length >= 3) {
          distractors = otherCards.sort(() => Math.random() - 0.5).slice(0, 3).map(c => c.answer);
        } else {
          // Fallback distractor generation
          distractors = [
            card.answer + " (Modified A)",
            card.answer + " (Option B)",
            "None of the above"
          ];
        }

        const options = [card.answer, ...distractors].sort(() => Math.random() - 0.5);

        return {
          question: card.question,
          options,
          correctAnswer: card.answer,
          userAnswer: null,
          timeSpent: 0
        };
      });

      setCurrentQuestions(quizQuestions);
      setCurrentQuestionIndex(0);
      setScore(0);
      setQuizState('playing');
      setTimeLeft(quizConfig.timePerQuestion);
      setQuizStartTime(Date.now());
      setIsAnswering(false);
    };

    useEffect(() => {
      if (quizState === 'playing' && !isAnswering && quizConfig.timePerQuestion > 0) {
        timerRef.current = setInterval(() => {
          setTimeLeft(prev => {
            if (prev <= 1) {
              handleAnswer(null); // Time out
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }, [quizState, isAnswering, currentQuestionIndex]);

    const handleAnswer = (answer: string | null) => {
      if (isAnswering) return;
      if (timerRef.current) clearInterval(timerRef.current);
      
      setIsAnswering(true);
      const timeSpent = quizConfig.timePerQuestion - timeLeft;
      
      const newQuestions = [...currentQuestions];
      newQuestions[currentQuestionIndex].userAnswer = answer;
      newQuestions[currentQuestionIndex].timeSpent = timeSpent;
      setCurrentQuestions(newQuestions);

      const isCorrect = answer === currentQuestions[currentQuestionIndex].correctAnswer;
      if (isCorrect) {
        setScore(prev => prev + 1);
        if (profile.soundEnabled) { /* Chime */ }
      } else {
        if (profile.soundEnabled) { /* Buzz */ }
      }

      const pauseTime = quizConfig.instantFeedback ? 1500 : 500;
      
      setTimeout(() => {
        if (currentQuestionIndex < currentQuestions.length - 1) {
          setCurrentQuestionIndex(prev => prev + 1);
          setTimeLeft(quizConfig.timePerQuestion);
          setIsAnswering(false);
        } else {
          finishQuiz(newQuestions);
        }
      }, pauseTime);
    };

    const finishQuiz = (questions: QuizQuestion[]) => {
      const finalScore = questions.filter(q => q.userAnswer === q.correctAnswer).length;
      const percentage = Math.round((finalScore / questions.length) * 100);
      let grade: QuizResult['grade'] = 'F';
      if (percentage >= 90) grade = 'A';
      else if (percentage >= 70) grade = 'B';
      else if (percentage >= 50) grade = 'C';
      else if (percentage >= 30) grade = 'D';

      const result: QuizResult = {
        id: Date.now().toString(),
        deckId: selectedDeckId!,
        deckName: selectedDeck!.name,
        questions,
        score: finalScore,
        total: questions.length,
        percentage,
        grade,
        totalTime: Math.round((Date.now() - quizStartTime) / 1000),
        date: new Date().toISOString()
      };

      setQuizHistory([result, ...quizHistory]);
      setLastQuizResult(result);
      setQuizState('results');
    };

    if (selectedPastQuiz) {
      return (
        <div className="p-6 pb-28 max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setSelectedPastQuiz(null)} className="p-2 bg-gray-100 rounded-full"><ChevronLeft size={20}/></button>
            <h2 className="text-xl font-display font-bold">Quiz Review</h2>
          </div>
          
          <div className="bg-white rounded-[2rem] p-8 shadow-sm text-center">
            <div className={`inline-block px-6 py-2 rounded-full text-sm font-bold mb-4 ${
              selectedPastQuiz.grade === 'A' ? 'bg-green-100 text-green-600' : 
              selectedPastQuiz.grade === 'B' ? 'bg-blue-100 text-blue-600' :
              'bg-orange-100 text-orange-600'
            }`}>
              Grade {selectedPastQuiz.grade} • {selectedPastQuiz.percentage}%
            </div>
            <h3 className="text-3xl font-display font-bold mb-1">{selectedPastQuiz.score} / {selectedPastQuiz.total}</h3>
            <p className="text-gray-400 text-sm">{selectedPastQuiz.deckName} • {new Date(selectedPastQuiz.date).toLocaleDateString()}</p>
          </div>

          <div className="space-y-4">
            {selectedPastQuiz.questions.map((q, i) => (
              <div key={i} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                <p className="text-sm font-bold text-gray-400 mb-2 uppercase tracking-widest">Question {i + 1}</p>
                <p className="font-bold mb-4">{q.question}</p>
                <div className="space-y-2">
                  <div className={`p-3 rounded-xl text-sm font-medium flex justify-between items-center ${q.userAnswer === q.correctAnswer ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    <span>Your Answer: {q.userAnswer || 'Skipped'}</span>
                    {q.userAnswer === q.correctAnswer ? <Check size={16}/> : <X size={16}/>}
                  </div>
                  {q.userAnswer !== q.correctAnswer && (
                    <div className="p-3 bg-green-50 text-green-700 rounded-xl text-sm font-medium flex justify-between items-center">
                      <span>Correct Answer: {q.correctAnswer}</span>
                      <Check size={16}/>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (quizState === 'home') {
      return (
        <div className="p-6 pb-28 max-w-2xl mx-auto space-y-8">
          <div className="flex flex-col items-center text-center">
            <div className="text-6xl mb-4">🧠</div>
            <h2 className="text-3xl font-display font-bold">Quiz Mode</h2>
            <p className="text-gray-400">Test your knowledge and master your subjects.</p>
          </div>

          {decks.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-gray-200 rounded-[3rem] p-12 text-center">
              <p className="text-gray-400 font-medium mb-6">Create some flashcard decks first to start a quiz!</p>
              <button 
                onClick={() => setActiveTab('flashcards')}
                className="bg-primary text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-primary/20"
              >
                Go to Flashcards
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-4">
                {decks.map(deck => (
                  <div key={deck.id} className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="bg-primary/10 text-primary text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">{deck.subject}</span>
                        <span className="text-xs text-gray-400 font-medium">{deck.masteryPercent}% Mastered</span>
                      </div>
                      <h4 className="font-bold text-lg">{deck.name}</h4>
                    </div>
                    <button 
                      onClick={() => { setSelectedDeckId(deck.id); setQuizState('config'); }}
                      className="bg-primary text-white p-3 rounded-2xl shadow-lg shadow-primary/20"
                    >
                      <Brain size={20}/>
                    </button>
                  </div>
                ))}
              </div>

              {quizHistory.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-display font-bold px-2">Past Quizzes</h3>
                  <div className="space-y-3">
                    {quizHistory.map(q => (
                      <div 
                        key={q.id} 
                        onClick={() => setSelectedPastQuiz(q)}
                        className="bg-white/60 p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold ${
                            q.grade === 'A' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {q.grade}
                          </div>
                          <div>
                            <p className="font-bold text-sm line-clamp-1">{q.deckName}</p>
                            <p className="text-[10px] text-gray-400 font-bold uppercase">{new Date(q.date).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">{q.score}/{q.total}</p>
                          <p className="text-[10px] text-gray-400 font-bold uppercase">{q.percentage}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    if (quizState === 'config') {
      return (
        <div className="p-6 pb-28 max-w-lg mx-auto space-y-8">
          <div className="flex items-center gap-4">
            <button onClick={() => setQuizState('home')} className="p-2 bg-gray-100 rounded-full"><ChevronLeft size={20}/></button>
            <h2 className="text-xl font-display font-bold">Quiz Setup</h2>
          </div>

          <div className="bg-white rounded-[2rem] p-8 shadow-sm space-y-6">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Questions Count</p>
              <div className="flex gap-2">
                {[5, 10, 15, -1].map(n => (
                  <button 
                    key={n}
                    onClick={() => setQuizConfig({...quizConfig, count: n})}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold ${quizConfig.count === n ? 'bg-primary text-white' : 'bg-gray-50 text-gray-500'}`}
                  >
                    {n === -1 ? 'All' : n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Time per Question</p>
              <div className="flex gap-2 flex-wrap">
                {[15, 30, 60, 0].map(s => (
                  <button 
                    key={s}
                    onClick={() => setQuizConfig({...quizConfig, timePerQuestion: s})}
                    className={`flex-1 min-w-[70px] py-3 rounded-xl text-xs font-bold ${quizConfig.timePerQuestion === s ? 'bg-primary text-white' : 'bg-gray-50 text-gray-500'}`}
                  >
                    {s === 0 ? 'No Timer' : `${s}s`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Difficulty Filter</p>
              <div className="flex gap-2">
                {['all', 'hard', 'medhard'].map(d => (
                  <button 
                    key={d}
                    onClick={() => setQuizConfig({...quizConfig, difficulty: d as any})}
                    className={`flex-1 py-3 rounded-xl text-[10px] uppercase font-bold ${quizConfig.difficulty === d ? 'bg-primary text-white' : 'bg-gray-50 text-gray-500'}`}
                  >
                    {d === 'medhard' ? 'Med + Hard' : d}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 space-y-4 border-t border-gray-50">
               <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Shuffle Questions</span>
                  <button onClick={() => setQuizConfig({...quizConfig, shuffle: !quizConfig.shuffle})} className={`w-10 h-5 rounded-full transition-all relative ${quizConfig.shuffle ? 'bg-primary' : 'bg-gray-200'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${quizConfig.shuffle ? 'left-6' : 'left-1'}`} />
                  </button>
               </div>
               <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Instant Feedback</span>
                  <button onClick={() => setQuizConfig({...quizConfig, instantFeedback: !quizConfig.instantFeedback})} className={`w-10 h-5 rounded-full transition-all relative ${quizConfig.instantFeedback ? 'bg-primary' : 'bg-gray-200'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${quizConfig.instantFeedback ? 'left-6' : 'left-1'}`} />
                  </button>
               </div>
            </div>

            <button 
              onClick={startQuiz}
              className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 mt-4"
            >
              Start Quiz
            </button>
          </div>
        </div>
      );
    }

    if (quizState === 'playing') {
      const q = currentQuestions[currentQuestionIndex];
      const progress = ((currentQuestionIndex + 1) / currentQuestions.length) * 100;
      const timerPercentage = (timeLeft / quizConfig.timePerQuestion) * 100;

      return (
        <div className="p-6 pb-28 max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Question</span>
              <span className="font-bold">{currentQuestionIndex + 1} / {currentQuestions.length}</span>
            </div>
            
            {quizConfig.timePerQuestion > 0 && (
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-gray-100" />
                  <circle 
                    cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" 
                    strokeDasharray={125.6} 
                    strokeDashoffset={125.6 * (1 - timeLeft / quizConfig.timePerQuestion)}
                    className="text-primary transition-all duration-1000 linear"
                  />
                </svg>
                <span className="absolute text-xs font-bold">{timeLeft}</span>
              </div>
            )}

            <div className="flex flex-col text-right">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Score</span>
              <span className="font-bold text-primary">{score} / {currentQuestions.length}</span>
            </div>
          </div>

          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
             <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} className="h-full bg-primary" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div 
              key={currentQuestionIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-[2rem] p-10 shadow-xl min-h-[300px] flex flex-col justify-center items-center text-center relative border-b-8 border-primary"
            >
               <h3 className="text-2xl font-bold leading-relaxed">{q.question}</h3>
            </motion.div>
          </AnimatePresence>

          <div className="grid gap-3">
            {q.options.map((opt, i) => {
              let btnClass = "bg-white border-2 border-gray-100 text-gray-700 hover:border-primary/30";
              let statusIcon = null;

              if (isAnswering) {
                if (opt === q.correctAnswer) {
                  btnClass = "bg-green-50 border-green-500 text-green-700";
                  statusIcon = <Check size={18} />;
                } else if (opt === q.userAnswer) {
                  btnClass = "bg-red-50 border-red-500 text-red-700";
                  statusIcon = <X size={18} />;
                } else {
                  btnClass = "opacity-50 border-gray-100";
                }
              }

              return (
                <button 
                  key={i}
                  disabled={isAnswering}
                  onClick={() => handleAnswer(opt)}
                  className={`w-full p-5 rounded-2xl font-bold flex items-center justify-between text-left transition-all ${btnClass}`}
                >
                  <span className="flex items-center gap-4">
                    <span className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-xs text-gray-400 group-hover:bg-primary/10 group-hover:text-primary">{String.fromCharCode(65 + i)}</span>
                    {opt}
                  </span>
                  {statusIcon}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button 
              onClick={() => handleAnswer(null)}
              disabled={isAnswering}
              className="text-xs font-bold text-gray-400 uppercase tracking-widest p-2 hover:text-gray-600"
            >
              Skip Question
            </button>
          </div>
        </div>
      );
    }

    if (quizState === 'results' && lastQuizResult) {
      const motivationalMsg = 
        lastQuizResult.percentage >= 90 ? "Outstanding! You've mastered this material." :
        lastQuizResult.percentage >= 70 ? "Solid work! Review the ones you missed and you'll ace it." :
        lastQuizResult.percentage >= 50 ? "Getting there! Spend more time with the flashcards." :
        "No worries. Every expert was once a beginner.";

      return (
        <div className="p-6 pb-28 max-w-lg mx-auto space-y-8">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-[3rem] p-10 shadow-xl text-center overflow-hidden relative">
            <div className={`text-6xl mb-6 ${lastQuizResult.percentage >= 70 ? 'animate-bounce' : ''}`}>
              {lastQuizResult.percentage >= 90 ? '🏆' : lastQuizResult.percentage >= 70 ? '⭐' : '📚'}
            </div>
            <h2 className="text-4xl font-display font-bold mb-2">Grade {lastQuizResult.grade}</h2>
            <div className="text-5xl font-bold text-primary mb-4">{lastQuizResult.score} / {lastQuizResult.total}</div>
            <p className="text-gray-500 font-medium leading-relaxed mb-8 px-4">{motivationalMsg}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-gray-50 p-4 rounded-2xl">
                <p className="text-lg font-bold">{lastQuizResult.totalTime}s</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase">Time Taken</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl">
                <p className="text-lg font-bold">{lastQuizResult.percentage}%</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase">Accuracy</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={startQuiz}
                className="bg-primary text-white py-4 rounded-2xl font-bold shadow-lg shadow-primary/20"
              >
                Retake This Quiz
              </button>
              <button 
                onClick={() => setQuizState('home')}
                className="bg-gray-100 text-gray-700 py-4 rounded-2xl font-bold"
              >
                Back to Quiz Home
              </button>
            </div>

            {/* Confetti-like bits */}
            {lastQuizResult.percentage >= 80 && [...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: [0, 1, 0], y: [-100 - (i * 20)], x: [(i - 6) * 30] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.1 }}
                className="absolute bottom-0 left-1/2 w-2 h-2 rounded-full"
                style={{ backgroundColor: i % 2 === 0 ? '#6C5CE7' : '#00CEFF' }}
              />
            ))}
          </motion.div>
        </div>
      );
    }

    return null;
  };

  if (!showApp) return <LandingPage />;

  return (
    <div className="min-h-screen pb-20 relative">
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between md:hidden">
         <div className="flex items-center gap-2">
            <span className="text-xl">🎓</span>
            <span className="text-lg font-display font-bold">PadhAI</span>
          </div>
          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">{profile.name[0]}</div>
      </header>

      <main className="pt-20 md:pt-10">
        {activeTab === 'home' && <DashboardTab />}
        {activeTab === 'flashcards' && <FlashcardsTab />}
        {activeTab === 'quiz' && <QuizTab />}
        {activeTab === 'tutor' && <TutorTab />}
        {activeTab === 'profile' && <ProfileTab />}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-t border-gray-100 px-2 py-3 flex justify-around items-center safe-area-bottom shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
        {[
          { id: 'home', icon: <Home size={24}/>, label: 'Home' },
          { id: 'flashcards', icon: <CreditCard size={24}/>, label: 'Cards' },
          { id: 'quiz', icon: <Brain size={24}/>, label: 'Quiz' },
          { id: 'tutor', icon: <MessageSquare size={24}/>, label: 'Chat' },
          { id: 'profile', icon: <User size={24}/>, label: 'You' },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${activeTab === tab.id ? 'text-primary scale-110' : 'text-gray-300'}`}
          >
            <div className={`p-2 rounded-2xl transition-colors ${activeTab === tab.id ? 'bg-primary/10' : ''}`}>
              {tab.icon}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
