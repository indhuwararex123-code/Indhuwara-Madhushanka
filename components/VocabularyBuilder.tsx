import React, { useState, useEffect, useRef } from 'react';
import { getVocabularyList, textToSpeech } from '../services/geminiService';
// FIX: Added decodeAudioData import
import { decode, decodeAudioData } from '../utils/audio';
import { Icon } from '../constants';

interface VocabItem {
  word: string;
  synonym: string;
  example: string;
}

const VocabularyBuilder: React.FC = () => {
  const [vocabList, setVocabList] = useState<VocabItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playingWord, setPlayingWord] = useState<string | null>(null);

  // FIX: Use AudioContext for correct PCM audio playback
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const fetchVocab = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await getVocabularyList();
      setVocabList(list);
    } catch (err) {
      setError('Failed to load vocabulary. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVocab();
    return () => {
      // Ensure audio context is closed on unmount
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, []);

  const playPronunciation = async (word: string) => {
    if (playingWord) {
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
      }
    }
    setPlayingWord(word);
    try {
      // FIX: Decode and play audio using AudioContext
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const base64Audio = await textToSpeech(word);
      const audioBuffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        setPlayingWord(null);
        audioSourceRef.current = null;
      };
      source.start();
      audioSourceRef.current = source;
    } catch (error) {
      console.error('Failed to play audio:', error);
      setPlayingWord(null);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Vocabulary Builder</h1>
      <p className="text-gray-500 dark:text-gray-400">Expand your lexical range with Band 8+ words.</p>
      
      {isLoading && <p>Loading vocabulary...</p>}
      {error && <p className="text-red-500">{error}</p>}

      <div className="space-y-4">
        {vocabList.map((item, index) => (
          <div key={index} className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-md">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-blue-600 dark:text-blue-400">{item.word}</h2>
              <button
                onClick={() => playPronunciation(item.word)}
                // FIX: Disable all buttons while any audio is playing to prevent spamming
                disabled={!!playingWord}
                className="text-gray-500 hover:text-blue-500 disabled:opacity-50"
              >
                {playingWord === item.word ? 'Playing...' : <Icon name="headset" className="h-6 w-6"/>}
              </button>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Synonym: {item.synonym}</p>
            <p className="text-gray-700 dark:text-gray-300 mt-3 italic">"{item.example}"</p>
          </div>
        ))}
      </div>
      
       <div className="text-center pt-4">
         <button onClick={fetchVocab} disabled={isLoading} className="px-6 py-2 font-semibold text-white bg-blue-500 rounded-lg shadow-md hover:bg-blue-600 disabled:opacity-50">
           Get New Words
         </button>
      </div>
    </div>
  );
};

export default VocabularyBuilder;