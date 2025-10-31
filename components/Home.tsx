import React, { useState, useEffect } from 'react';
import { AppView } from '../types';
import { Icon } from '../constants';

interface HomeProps {
  setView: (view: AppView) => void;
}

const Home: React.FC<HomeProps> = ({ setView }) => {
  const [bandProgress, setBandProgress] = useState(0);
  const [goalProgress, setGoalProgress] = useState(0);

  useEffect(() => {
    // Animate progress bars on mount
    const timer = setTimeout(() => {
      setBandProgress((6.5 / 9) * 100);
      setGoalProgress((8 / 15) * 100);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="p-4 md:p-8 space-y-8 animate-fade-in">
        <header>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white">Welcome to IELTS Boost AI</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Speak Smart. Listen Better. Score Higher.</p>
        </header>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Your Progress</h2>
            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-300">Estimated Band</span>
                    <span className="font-bold text-blue-500">6.5 / 9.0</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div className="bg-blue-500 h-4 rounded-full transition-all duration-1000 ease-out" style={{ width: `${bandProgress}%` }}></div>
                </div>
            </div>
             <div className="space-y-3 mt-4">
                <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-300">Daily Goal</span>
                    <span className="font-bold text-green-500">8 / 15 mins</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div className="bg-green-500 h-4 rounded-full transition-all duration-1000 ease-out" style={{ width: `${goalProgress}%` }}></div>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <QuickStartButton icon="microphone" title="Start Speaking Practice" onClick={() => setView(AppView.Speaking)} />
            <QuickStartButton icon="headset" title="Start Listening Practice" onClick={() => setView(AppView.Listening)} />
            <QuickStartButton icon="book" title="Vocabulary Builder" onClick={() => setView(AppView.Vocabulary)} />
            <QuickStartButton icon="chart" title="View Feedback History" onClick={() => setView(AppView.Reports)} />
        </div>
    </div>
  );
};

const QuickStartButton: React.FC<{ icon: string; title: string; onClick: () => void }> = ({ icon, title, onClick }) => (
    <button onClick={onClick} className="w-full bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md hover:shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-300 flex items-center space-x-4 text-left">
        <Icon name={icon} className="h-8 w-8 text-blue-500" />
        <span className="text-lg font-semibold text-gray-800 dark:text-white">{title}</span>
    </button>
);


export default Home;