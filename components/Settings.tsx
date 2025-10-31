import React, { useState, useEffect } from 'react';

type Theme = 'light' | 'dark' | 'system';

const Settings: React.FC = () => {
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('09:00');
  const [savedMessage, setSavedMessage] = useState(false);
  const [theme, setTheme] = useState<Theme>('system');

  // Load settings from localStorage on component mount
  useEffect(() => {
    try {
        const savedEnabled = localStorage.getItem('remindersEnabled');
        if (savedEnabled) {
          setRemindersEnabled(JSON.parse(savedEnabled));
        }
        const savedTime = localStorage.getItem('reminderTime');
        if (savedTime) {
          setReminderTime(savedTime);
        }
        const savedTheme = localStorage.getItem('theme') as Theme;
        if (savedTheme) {
            setTheme(savedTheme);
        }
    } catch (error) {
        console.error("Failed to load settings from localStorage", error);
    }
  }, []);

  const handleReminderSave = () => {
    try {
        localStorage.setItem('remindersEnabled', JSON.stringify(remindersEnabled));
        localStorage.setItem('reminderTime', reminderTime);
        setSavedMessage(true);
        setTimeout(() => setSavedMessage(false), 3000);
    } catch (error) {
        console.error("Failed to save reminder settings to localStorage", error);
    }
  };

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark' || (newTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Settings</h1>
      
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Appearance</h2>
           <div className="flex items-center space-x-2 mt-4 bg-gray-100 dark:bg-gray-700 rounded-full p-1">
                {(['light', 'dark', 'system'] as Theme[]).map(t => (
                    <button key={t} onClick={() => handleThemeChange(t)} className={`w-full px-4 py-2 text-sm font-semibold rounded-full capitalize ${theme === t ? 'bg-blue-500 text-white' : 'text-gray-600 dark:text-gray-300'}`}>
                        {t}
                    </button>
                ))}
            </div>
        </div>
      </div>
      
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Daily Practice Reminders</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Stay consistent with your practice goals.</p>
        </div>

        <div className="flex items-center justify-between border-t dark:border-gray-700 pt-4">
          <label htmlFor="reminder-toggle" className="font-medium text-gray-800 dark:text-gray-200 cursor-pointer">Enable Reminders</label>
          <div className="relative inline-block w-10 mr-2 align-middle select-none">
            <input 
              type="checkbox" 
              name="reminder-toggle" 
              id="reminder-toggle" 
              checked={remindersEnabled}
              onChange={() => setRemindersEnabled(!remindersEnabled)}
              className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
            />
            <label htmlFor="reminder-toggle" className="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 dark:bg-gray-600 cursor-pointer"></label>
          </div>
          <style>{`
            .toggle-checkbox:checked { right: 0; border-color: #3B82F6; }
            .toggle-checkbox:checked + .toggle-label { background-color: #3B82F6; }
          `}</style>
        </div>

        {remindersEnabled && (
          <div className="border-t dark:border-gray-700 pt-4 animate-fade-in">
            <label htmlFor="reminder-time" className="block font-medium text-gray-800 dark:text-gray-200 mb-2">Preferred Time</label>
            <input 
              type="time"
              id="reminder-time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full md:w-1/3 p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
            />
          </div>
        )}

        <div className="flex justify-end items-center pt-4 border-t dark:border-gray-700">
          {savedMessage && <span className="text-green-500 mr-4 animate-fade-in">Settings saved!</span>}
          <button onClick={handleReminderSave} className="px-6 py-2 font-semibold text-white bg-blue-500 rounded-lg shadow-md hover:bg-blue-600">
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;