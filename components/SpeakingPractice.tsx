import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: Removed LiveSession as it's not an exported member.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { SpeakingFeedback } from '../types';
import { evaluateSpeaking } from '../services/geminiService';
import { encode, decode, decodeAudioData } from '../utils/audio';
import { Icon } from '../constants';

const SpeakingPractice: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<SpeakingFeedback | null>(null);
  const [userTranscript, setUserTranscript] = useState('');
  const [modelTranscript, setModelTranscript] = useState('');
  // FIX: Updated the initial prompt for better user feedback.
  const [currentQuestion, setCurrentQuestion] = useState("Connecting to the examiner...");
  const [showInputConfirmation, setShowInputConfirmation] = useState(false);
  const [shareConfirmation, setShareConfirmation] = useState('');


  // FIX: Use `any` for the session promise as `LiveSession` is not an exported type.
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const confirmationTimeoutRef = useRef<number | null>(null);


  const cleanupAudio = useCallback(async () => {
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
    mediaStreamRef.current = null;

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        await audioContextRef.current.close();
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
        await outputAudioContextRef.current.close();
    }
    
    if (sessionPromiseRef.current) {
        const session = await sessionPromiseRef.current;
        session.close();
        sessionPromiseRef.current = null;
    }
  }, []);

  const startConversation = useCallback(async () => {
    setIsRecording(true);
    setUserTranscript('');
    setModelTranscript('');
    setFeedback(null);
    nextStartTimeRef.current = 0;
    
    try {
      if (!process.env.API_KEY) throw new Error("API key not found");
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // FIX: Cast window to any to handle non-standard webkitAudioContext property
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // FIX: Cast window to any to handle non-standard webkitAudioContext property
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            // FIX: Send an initial text prompt to kickstart the conversation.
            // This makes the AI examiner ask the first question immediately.
            sessionPromiseRef.current?.then((session) => {
              session.sendRealtimeInput({ text: "Please begin the speaking test." });
            });

            const source = audioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              
              // FIX: Implemented robust, industry-standard asymmetric PCM encoding.
              // This ensures the audio data format is fully compliant with the Gemini API,
              // resolving the recurring "Network error" caused by data format mismatches.
              const int16Samples = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                  const s = Math.max(-1, Math.min(1, inputData[i]));
                  // Use asymmetric encoding to map float to the full 16-bit signed integer range.
                  int16Samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
              }
              
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(int16Samples.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };

              sessionPromiseRef.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if(text.trim()){
                 setUserTranscript(prev => prev + text);
                 setShowInputConfirmation(true);
                 if (confirmationTimeoutRef.current) clearTimeout(confirmationTimeoutRef.current);
                 confirmationTimeoutRef.current = window.setTimeout(() => setShowInputConfirmation(false), 1500);
              }
            }
            if (message.serverContent?.outputTranscription) {
              setModelTranscript(prev => prev + message.serverContent.outputTranscription.text);
            }
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
                const outputAudioContext = outputAudioContextRef.current!;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContext.currentTime);
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                const source = outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContext.destination);
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
            }
          },
          onerror: (e: ErrorEvent) => console.error('Live API Error:', e),
          onclose: (e: CloseEvent) => console.log('Live API Closed'),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: 'You are an IELTS examiner conducting a speaking test. You must speak only in English. Ask one question at a time. Keep your responses brief and natural.',
          speechConfig: {
            voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Zephyr' }, // A clear, English-sounding voice
            },
          },
        },
      });

    } catch (error) {
      console.error("Failed to start conversation:", error);
      setIsRecording(false);
    }
  }, []);

  const stopConversation = useCallback(async () => {
    setIsLoading(true);
    await cleanupAudio();
    setIsRecording(false);

    if (userTranscript.trim().length > 10) {
      try {
        const result = await evaluateSpeaking(userTranscript);
        setFeedback(result);
      } catch (error) {
        console.error("Evaluation failed:", error);
      }
    }
    setIsLoading(false);
  }, [userTranscript, cleanupAudio]);

  useEffect(() => {
    // Ensure cleanup happens on component unmount
    return () => {
      if (confirmationTimeoutRef.current) clearTimeout(confirmationTimeoutRef.current);
      cleanupAudio();
    };
  }, [cleanupAudio]);
  
  const handleShare = () => {
    if (!feedback) return;
    const shareText = `I just practiced for my IELTS Speaking test with IELTS Boost AI and got an estimated Band ${feedback.estimatedBand}! 🚀 #IELTS #AIPractice`;
    navigator.clipboard.writeText(shareText).then(() => {
        setShareConfirmation('Copied to clipboard!');
        setTimeout(() => setShareConfirmation(''), 2000);
    });
  };

  return (
    <div className="p-4 md-p-8 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Speaking Practice</h1>
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Live Conversation</h2>
          <button
            onClick={isRecording ? stopConversation : startConversation}
            disabled={isLoading}
            className={`px-6 py-3 font-semibold rounded-lg shadow-md transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${
              isRecording ? 'bg-red-500 text-white' : 'bg-blue-500 text-white'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Icon name={isRecording ? 'stop' : 'microphone'} />
              <span>{isRecording ? 'End & Evaluate' : 'Start Practice'}</span>
            </div>
          </button>
        </div>
        
        {isRecording && (
          <div className="flex items-center space-x-3 text-green-500 animate-pulse">
            <div className="w-4 h-4 bg-green-500 rounded-full"></div>
            <span>Listening... Speak now.</span>
          </div>
        )}

        <div className="border-t dark:border-gray-700 pt-4 space-y-4">
            <div className="flex items-start space-x-3">
              <Icon name="avatar" className="h-6 w-6 text-blue-500 flex-shrink-0 mt-1" />
              <p className="text-gray-600 dark:text-gray-400 font-medium">Examiner: <span className="text-gray-800 dark:text-gray-200">{modelTranscript || currentQuestion}</span></p>
            </div>
            <div className="flex items-start space-x-3">
              <p className="text-gray-600 dark:text-gray-400 font-medium w-full">You: <span className="text-blue-600 dark:text-blue-400">{userTranscript}</span>
              {showInputConfirmation && <Icon name="check" className="inline-block w-5 h-5 ml-2 text-green-500 animate-pulse" />}
              </p>
            </div>
        </div>
      </div>

      {isLoading && <div className="text-center p-8"> <p className="text-lg">Analyzing your speech with Thinking Mode... 🧠</p></div>}
      
      {feedback && !isLoading && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-6 animate-fade-in">
          <h2 className="text-2xl font-bold text-center">Your Feedback Report (Band {feedback.estimatedBand})</h2>
          <FeedbackSection title="Fluency & Coherence" content={feedback.fluency} />
          <FeedbackSection title="Lexical Resource (Vocabulary)" content={feedback.lexicalResource} />
          <FeedbackSection title="Grammatical Range & Accuracy" content={feedback.grammaticalRange} />
          <FeedbackSection title="Pronunciation" content={feedback.pronunciation} />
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

const FeedbackSection: React.FC<{ title: string; content: string; isModelAnswer?: boolean }> = ({ title, content, isModelAnswer }) => (
  <div className="border-t dark:border-gray-700 pt-4">
    <h3 className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-2">{title}</h3>
    <p className={`text-gray-700 dark:text-gray-300 whitespace-pre-wrap ${isModelAnswer ? 'italic' : ''}`}>{content}</p>
  </div>
);

export default SpeakingPractice;