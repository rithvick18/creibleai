import React, { useState, useEffect } from 'react';
import ContextPanel from './components/ContextPanel';
import ChatPanel from './components/ResponseViewer';
import Header from './components/Header';
import HistorySidebar from './components/HistorySidebar';
import CursorEffects from './components/CursorEffects';
import SettingsScreen from './components/SettingsScreen';
import SettingsModal from './components/SettingsModal';
import Dashboard from './components/Dashboard';
import { ChatMessage, ChatSession, AppSettings } from './types';
import { analyzeQuery, resolveGeminiApiKey } from './services/aiService';
import { DEFAULT_CONTEXT } from './constants';

const DEFAULT_SETTINGS: AppSettings = {
  provider: 'gemini',
  geminiKey: '',
  mistralKey: '',
  grokKey: '',
  geminiModel: 'gemini-2.5-flash',
  mistralModel: 'mistral-large-latest',
  grokModel: 'grok-3'
};

const App: React.FC = () => {
  // Layout State
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [currentView, setCurrentView] = useState<'chat' | 'settings'>('chat');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  // Application State
  const [contextText, setContextText] = useState<string>(DEFAULT_CONTEXT);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentQuery, setCurrentQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [mode, setMode] = useState<'normal' | 'clinical' | 'legal'>('normal');

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('creible_settings');
    if (saved) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      } catch (e) {}
    }
    return DEFAULT_SETTINGS;
  });

  // History State
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const savedHistory = localStorage.getItem('creible_history');
    if (savedHistory) {
      try {
        return JSON.parse(savedHistory);
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
    return [];
  });
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Save history on change
  useEffect(() => {
    localStorage.setItem('creible_history', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('creible_settings', JSON.stringify(settings));
  }, [settings]);

  // Helper: get active key for the current provider
  const getActiveKey = (s: AppSettings): string => {
    if (s.provider === 'gemini') return resolveGeminiApiKey(s);
    if (s.provider === 'mistral') return s.mistralKey.trim();
    return s.grokKey.trim();
  };

  const handleContextChange = (nextContext: string) => {
    setContextText(nextContext);
    if (currentSessionId) {
      setSessions(prev =>
        prev.map(s => (s.id === currentSessionId ? { ...s, contextText: nextContext } : s))
      );
    }
  };

  const handleModeChange = (nextMode: 'normal' | 'clinical' | 'legal') => {
    setMode(nextMode);
    if (currentSessionId) {
      setSessions(prev =>
        prev.map(s => (s.id === currentSessionId ? { ...s, mode: nextMode } : s))
      );
    }
  };

  const upsertSessionMessages = (
    sessionId: string,
    nextMessages: ChatMessage[],
    titleSource: string,
    activeMode: 'normal' | 'clinical' | 'legal',
    activeContext: string
  ) => {
    setSessions(prev => {
      const existing = prev.find(s => s.id === sessionId);
      const updatedSession: ChatSession = existing
        ? {
            ...existing,
            messages: nextMessages,
            timestamp: Date.now(),
            mode: activeMode,
            contextText: activeContext
          }
        : {
            id: sessionId,
            title: titleSource.slice(0, 30) + (titleSource.length > 30 ? '...' : ''),
            messages: nextMessages,
            timestamp: Date.now(),
            mode: activeMode,
            contextText: activeContext
          };
      return [updatedSession, ...prev.filter(s => s.id !== sessionId)];
    });
  };

  const sendMessage = async (
    rawQuery: string,
    baseMessages: ChatMessage[] = messages,
    baseSessionId: string | null = currentSessionId,
    activeContext: string = contextText
  ) => {
    const query = rawQuery.trim();
    if (!query || isLoading) return;

    // Auto-open settings modal if no API key is saved
    if (!getActiveKey(settings)) {
      setIsSettingsModalOpen(true);
      return;
    }

    setCurrentQuery('');
    setIsLoading(true);

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: Date.now()
    };

    const updatedMessages = [...baseMessages, userMsg];
    setMessages(updatedMessages);

    const sessionId = baseSessionId || Date.now().toString();
    if (!baseSessionId) {
      setCurrentSessionId(sessionId);
    }

    upsertSessionMessages(sessionId, updatedMessages, query, mode, activeContext);

    try {
      const result = await analyzeQuery(activeContext, query, mode, settings, undefined, baseMessages);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.answer,
        thinking: result.thinking,
        verificationStatus: result.verificationStatus,
        sources: result.sources,
        timestamp: Date.now()
      };

      const finalMessages = [...updatedMessages, aiMsg];
      setMessages(finalMessages);
      upsertSessionMessages(sessionId, finalMessages, query, mode, activeContext);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${message}`,
        timestamp: Date.now()
      };
      const errorMessages = [...updatedMessages, errorMsg];
      setMessages(errorMessages);
      upsertSessionMessages(sessionId, errorMessages, query, mode, activeContext);
    } finally {
      setIsLoading(false);
    }
  };

  // Session Management
  const handleNewChat = (initialPrompt: string = '') => {
    setMessages([]);
    setCurrentSessionId(null);
    if (initialPrompt.trim()) {
      void sendMessage(initialPrompt, [], null, contextText);
    } else {
      setCurrentQuery('');
      setContextText(DEFAULT_CONTEXT);
    }
  };

  const handleSelectSession = (id: string) => {
    const session = sessions.find(s => s.id === id);
    if (session) {
      setCurrentSessionId(id);
      setMessages(session.messages);
      setMode(session.mode);
      setContextText(session.contextText ?? DEFAULT_CONTEXT);
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    }
  };

  const handleDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
      handleNewChat();
    }
  };

  const handleSend = () => {
    void sendMessage(currentQuery);
  };



  const isPaneVisible = (mode === 'clinical' || mode === 'legal') && !isSidebarOpen;
  const showDashboard = currentView === 'chat' && messages.length === 0;

  return (
    <div className="h-screen w-screen overflow-hidden font-body bg-[#131318] text-[#e4e1e9] selection:bg-primary/30 relative">
      <CursorEffects />

      {currentView !== 'settings' && (
        <Header 
          mode={mode} 
          setMode={handleModeChange} 
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarOpen={isSidebarOpen}
          currentView={currentView}
          setView={setCurrentView}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
        />
      )}

      <HistorySidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={(id) => { handleSelectSession(id); setCurrentView('chat'); }}
        onNewChat={() => { handleNewChat(); setCurrentView('chat'); }}
        onDeleteSession={handleDeleteSession}
        setView={setCurrentView}
      />

      {/* Main Content Canvas */}
      <main className={`h-screen w-full flex flex-col relative transition-all duration-500 ${isSidebarOpen ? 'md:pl-72' : 'pl-0'}`}>
        
        {showDashboard && (
          <Dashboard 
            onNewChat={(prompt) => { handleNewChat(prompt); setCurrentView('chat'); }}
            setView={setCurrentView}
            settings={settings}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            mode={mode}
            setMode={handleModeChange}
          />
        )}

        {currentView === 'chat' && !showDashboard && (
          <div className={`flex-1 flex flex-col items-center justify-center relative overflow-hidden transition-all duration-500 pt-20 ${isPaneVisible ? 'md:pr-[400px]' : ''}`}>
            <ChatPanel 
              messages={messages} 
              currentQuery={currentQuery} 
              setCurrentQuery={setCurrentQuery} 
              onSend={handleSend}
              isLoading={isLoading}
              mode={mode}
              setMode={handleModeChange}
              isSidebarOpen={isSidebarOpen}
              isPaneVisible={isPaneVisible}
              setView={setCurrentView}
              setContextText={handleContextChange}
              onCloseSidebar={() => setIsSidebarOpen(false)}
            />
            
            {(mode === 'clinical' || mode === 'legal') && (
               <div className={`fixed right-0 top-20 bottom-0 w-full md:w-[400px] bg-[#131318]/90 backdrop-blur-3xl border-l border-white/5 transition-all duration-500 ease-in-out transform shadow-2xl z-20 ${isPaneVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'}`}>
                 <ContextPanel 
                   contextText={contextText} 
                   setContextText={handleContextChange}
                 />
               </div>
            )}
          </div>
        )}

        {currentView === 'settings' && <SettingsScreen settings={settings} setSettings={setSettings} />}

      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        setSettings={setSettings}
      />

    </div>
  );
};

export default App;
