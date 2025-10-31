export enum AppView {
  Home = 'Home',
  Speaking = 'Speaking',
  Listening = 'Listening',
  Writing = 'Writing',
  Vocabulary = 'Vocabulary',
  Reports = 'Reports',
  Settings = 'Settings',
}

export interface SpeakingFeedback {
  estimatedBand: number;
  fluency: string;
  lexicalResource: string;
  grammaticalRange: string;
  pronunciation: string;
  modelAnswer: string;
  vocabularySuggestions: { word: string; definition: string }[];
}

export interface WritingFeedback {
  estimatedBand: number;
  taskAchievement: string; // Task 1: Task Achievement, Task 2: Task Response
  coherenceAndCohesion: string;
  lexicalResource: string;
  grammaticalRangeAndAccuracy: string;
  modelAnswer: string;
}


export interface SpeakingSession {
  id: string;
  date: number;
  transcript: string;
  feedback: SpeakingFeedback;
}

export interface ListeningSession {
    id: string;
    date: number;
    score: number;
    totalQuestions: number;
}

export type PracticeHistory = {
    speaking: SpeakingSession[];
    listening: ListeningSession[];
};