import React, { useState, useEffect, useRef } from 'react';
import { generateListeningTask, textToSpeech } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audio';
import { Icon } from '../constants';

interface Question {
  question: string;
  options: string[];
  answer: string;
}

interface ListeningTask {
  script: string;
  questions: Question[];
}

const ListeningPractice: React.FC = () => {
  const [task, setTask] = useState<ListeningTask | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  // FIX: Use AudioContext for correct PCM audio playback
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const fetchTask = async () => {
    setIsLoading(true);
    setError(null);
    setTask(null);
    setUserAnswers([]);
    setShowResults(false);
    setIsPlaying(false);
    if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current = null;
    }
    audioBufferRef.current = null;
    try {
      const listeningTask = await generateListeningTask();
      setTask(listeningTask);

      // FIX: Decode audio using AudioContext instead of creating a blob URL
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const base64Audio = await textToSpeech(listeningTask.script);
      const audioBuffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
      audioBufferRef.current = audioBuffer;
      setUserAnswers(new Array(listeningTask.questions.length).fill(''));
    } catch (err) {
      setError('Failed to load listening task. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
     return () => {
      // Ensure audio context is closed on unmount
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close();
      }
    };
  }, []);

  const handleAnswerChange = (questionIndex: number, answer: string) => {
    const newAnswers = [...userAnswers];
    newAnswers[questionIndex] = answer;
    setUserAnswers(newAnswers);
  };
  
  const calculateScore = () => {
    return userAnswers.reduce((score, userAnswer, index) => {
        return userAnswer === task?.questions[index].answer ? score + 1 : score;
    }, 0);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current = null;
      }
      setIsPlaying(false);
    } else if (audioContextRef.current && audioBufferRef.current && audioContextRef.current.state !== 'closed') {
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBufferRef.current;
      source.playbackRate.value = playbackRate;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        setIsPlaying(false);
        audioSourceRef.current = null;
      };
      source.start();
      audioSourceRef.current = source;
      setIsPlaying(true);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Listening Practice</h1>
      
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
        {isLoading && <p>Loading new task...</p>}
        {error && <p className="text-red-500">{error}</p>}
        
        {task && (
          <div className="space-y-6">
            <div className="flex items-start space-x-3">
              <Icon name="avatar" className="h-8 w-8 text-blue-500 flex-shrink-0" />
              <div>
                <h2 className="text-xl font-semibold">Instructions</h2>
                <p className="text-gray-600 dark:text-gray-300">Listen to the audio clip and answer the questions below.</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4">
                <button onClick={togglePlayback} disabled={!audioBufferRef.current || isLoading} className="bg-blue-500 text-white p-4 rounded-full shadow-lg disabled:opacity-50">
                    <Icon name={isPlaying ? "stop" : "play"} className="h-6 w-6" />
                </button>
                <div className="flex items-center space-x-2 bg-gray-100 dark:bg-gray-700 rounded-full p-1">
                    {[0.75, 1, 1.25].map(rate => (
                        <button key={rate} onClick={() => setPlaybackRate(rate)} className={`px-4 py-1 text-sm font-semibold rounded-full ${playbackRate === rate ? 'bg-blue-500 text-white' : 'text-gray-600 dark:text-gray-300'}`}>
                            {rate}x
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
              {task.questions.map((q, qIndex) => (
                <div key={qIndex} className="border-t dark:border-gray-700 pt-4">
                  <p className="font-semibold mb-2">{qIndex + 1}. {q.question}</p>
                  <div className="space-y-2">
                    {q.options.map((option, oIndex) => (
                      <label key={oIndex} className={`flex items-center p-3 rounded-lg border-2 transition-colors ${
                        showResults 
                          ? (option === q.answer ? 'border-green-500 bg-green-50 dark:bg-green-900/50' : (userAnswers[qIndex] === option ? 'border-red-500 bg-red-50 dark:bg-red-900/50' : 'border-gray-300 dark:border-gray-600'))
                          : 'border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}>
                        <input
                          type="radio"
                          name={`question-${qIndex}`}
                          value={option}
                          checked={userAnswers[qIndex] === option}
                          onChange={() => handleAnswerChange(qIndex, option)}
                          disabled={showResults}
                          className="mr-3"
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {showResults && (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg text-center">
                    <h3 className="text-xl font-bold text-blue-800 dark:text-blue-200">You scored {calculateScore()} out of {task.questions.length}</h3>
                </div>
            )}

            <div className="flex justify-end space-x-4">
                <button onClick={fetchTask} className="px-6 py-2 font-semibold text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300">
                    New Task
                </button>
                <button onClick={() => setShowResults(true)} disabled={showResults} className="px-6 py-2 font-semibold text-white bg-green-500 rounded-lg hover:bg-green-600 disabled:opacity-50">
                    Check Answers
                </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ListeningPractice;