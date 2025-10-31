import React, { useState, useEffect } from 'react';
import { AppView } from './types';
import { NAV_ITEMS, Icon } from './constants';
import Home from './components/Home';
import SpeakingPractice from './components/SpeakingPractice';
import ListeningPractice from './components/ListeningPractice';
import VocabularyBuilder from './components/VocabularyBuilder';
import Reports from './components/Reports';
import Settings from './components/Settings';
import WritingPractice from './components/WritingPractice';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.Home);

  useEffect(() => {
    // Apply theme on initial load
    const theme = localStorage.getItem('theme');
    if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const renderView = () => {
    switch (currentView) {
      case AppView.Home:
        return <Home setView={setCurrentView} />;
      case AppView.Speaking:
        return <SpeakingPractice />;
      case AppView.Listening:
        return <ListeningPractice />;
      case AppView.Writing:
        return <WritingPractice />;
      case AppView.Vocabulary:
        return <VocabularyBuilder />;
      case AppView.Reports:
        return <Reports />;
      case AppView.Settings:
        return <Settings />;
      default:
        return <Home setView={setCurrentView} />;
    }
  };

  return (
    <div className="flex flex-col h-screen font-sans text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-gray-900">
      <main className="flex-1 overflow-y-auto pb-20">
        {renderView()}
      </main>
      
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-t-lg">
        <div className="flex justify-around max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.name}
              onClick={() => setCurrentView(item.name)}
              className={`flex flex-col items-center justify-center w-full pt-3 pb-2 text-sm transition-colors duration-200 ${
                currentView === item.name
                  ? 'text-blue-500 dark:text-blue-400'
                  : 'text-gray-500 dark:text-gray-400 hover:text-blue-500 dark:hover:text-blue-400'
              }`}
            >
              <Icon name={item.icon} className="h-6 w-6 mb-1" />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default App;