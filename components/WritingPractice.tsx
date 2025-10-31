import React, { useState, useMemo } from 'react';
import { WritingFeedback } from '../types';
import { generateWritingTask, evaluateWriting } from '../services/geminiService';
import { Icon } from '../constants';

type TaskType = 1 | 2;

const WritingPractice: React.FC = () => {
  const [taskType, setTaskType] = useState<TaskType>(2);
  const [taskPrompt, setTaskPrompt] = useState<string>('');
  const [userWriting, setUserWriting] = useState<string>('');
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareConfirmation, setShareConfirmation] = useState('');
  const [showCoachTip, setShowCoachTip] = useState(false);

  const handleGenerateTask = async () => {
    setIsLoading(true);
    setError(null);
    setFeedback(null);
    setUserWriting('');
    try {
      const prompt = await generateWritingTask(taskType);
      setTaskPrompt(prompt);
    } catch (err) {
      setError('Failed to generate a new task. Please try again.');
      setTaskPrompt('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (userWriting.trim().length < 50) {
      setError('Please write a more substantial response before submitting.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await evaluateWriting(taskPrompt, userWriting, taskType);
      setFeedback(result);
    } catch (err) {
      setError('Failed to get evaluation. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const wordCount = useMemo(() => {
    return userWriting.trim().split(/\s+/).filter(Boolean).length;
  }, [userWriting]);

  const handleShare = () => {
    if (!feedback) return;
    const shareText = `I just practiced for my IELTS Writing test with IELTS Boost AI and got an estimated Band ${feedback.estimatedBand}! 📝 #IELTS #AIPractice`;
    navigator.clipboard.writeText(shareText).then(() => {
        setShareConfirmation('Copied to clipboard!');
        setTimeout(() => setShareConfirmation(''), 2000);
    });
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Writing Practice</h1>
      
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <TaskTypeSelector selected={taskType} onSelect={setTaskType} type={1} label="Task 1: Report" />
          <TaskTypeSelector selected={taskType} onSelect={setTaskType} type={2} label="Task 2: Essay" />
          <button onClick={handleGenerateTask} disabled={isLoading} className="w-full sm:w-auto flex-grow px-4 py-2 font-semibold text-white bg-blue-500 rounded-lg shadow-md hover:bg-blue-600 disabled:opacity-50">
            {isLoading && !taskPrompt ? 'Generating...' : 'Generate New Task'}
          </button>
        </div>

        {taskPrompt && (
          <div className="relative border-t dark:border-gray-700 pt-4 space-y-4 animate-fade-in">
            <h2 className="text-xl font-semibold">Your Task</h2>
            <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
              <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{taskPrompt}</p>
            </div>

            <div>
              <textarea
                value={userWriting}
                onChange={(e) => setUserWriting(e.target.value)}
                placeholder={`Start writing your Task ${taskType} response here...`}
                className="w-full h-64 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                disabled={isLoading}
              />
              <p className="text-right text-sm text-gray-500 dark:text-gray-400 mt-1">
                Word Count: {wordCount} {taskType === 1 && '/ 150+'} {taskType === 2 && '/ 250+'}
              </p>
            </div>

            <div className="text-right">
              <button onClick={handleSubmit} disabled={isLoading || !userWriting} className="px-6 py-3 font-semibold text-white bg-green-500 rounded-lg shadow-md hover:bg-green-600 disabled:opacity-50">
                Submit for Evaluation
              </button>
            </div>
            
            <div className="absolute bottom-20 right-2">
                <button onClick={() => setShowCoachTip(!showCoachTip)} className="bg-purple-600 text-white p-3 rounded-full shadow-lg hover:bg-purple-700 transition-transform transform hover:scale-110">
                    <Icon name="avatar" className="h-6 w-6" />
                </button>
                 {showCoachTip && (
                    <div className="absolute bottom-full right-0 mb-2 w-64 bg-white dark:bg-gray-800 p-3 rounded-lg shadow-xl border dark:border-gray-700 animate-fade-in">
                        <p className="text-sm font-semibold text-purple-600 dark:text-purple-400">AI Coach Tip:</p>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">Try to use varied sentence structures. Start some sentences with a subordinate clause to improve your grammatical range score.</p>
                    </div>
                )}
            </div>

          </div>
        )}
      </div>

      {isLoading && feedback === null && <div className="text-center p-8"> <p className="text-lg">Evaluating your writing with Thinking Mode... 🧠</p></div>}
      {error && <p className="text-red-500 text-center">{error}</p>}
      
      {feedback && !isLoading && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-6 animate-fade-in">
          <h2 className="text-2xl font-bold text-center">Your Writing Feedback (Band {feedback.estimatedBand})</h2>
          <FeedbackSection title={`Task ${taskType === 1 ? 'Achievement' : 'Response'}`} content={feedback.taskAchievement} />
          <FeedbackSection title="Coherence & Cohesion" content={feedback.coherenceAndCohesion} />
          <FeedbackSection title="Lexical Resource" content={feedback.lexicalResource} />
          <FeedbackSection title="Grammatical Range & Accuracy" content={feedback.grammaticalRangeAndAccuracy} />
          <FeedbackSection title="Model Answer (Band 8+)" content={feedback.modelAnswer} isModelAnswer={true} />
            <div className="flex justify-end items-center pt-4 border-t dark:border-gray-700">
                {shareConfirmation && <span className="text-green-500 mr-4">{shareConfirmation}</span>}
                <button onClick={handleShare} className="flex items-center space-x-2 px-4 py-2 font-semibold text-white bg-indigo-500 rounded-lg shadow-md hover:bg-indigo-600">
                    <Icon name="share" className="h-5 w-5" />
                    <span>Share Results</span>
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

const TaskTypeSelector: React.FC<{ selected: TaskType, onSelect: (type: TaskType) => void, type: TaskType, label: string }> = ({ selected, onSelect, type, label }) => (
  <button
    onClick={() => onSelect(type)}
    className={`w-full sm:w-auto px-4 py-2 font-semibold rounded-lg transition-colors ${selected === type ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600'}`}
  >
    {label}
  </button>
);

const FeedbackSection: React.FC<{ title: string; content: string; isModelAnswer?: boolean }> = ({ title, content, isModelAnswer }) => (
  <div className="border-t dark:border-gray-700 pt-4">
    <h3 className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-2">{title}</h3>
    <p className={`text-gray-700 dark:text-gray-300 whitespace-pre-wrap ${isModelAnswer ? 'italic' : ''}`}>{content}</p>
  </div>
);

export default WritingPractice;