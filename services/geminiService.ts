import { GoogleGenAI, Type, Modality } from "@google/genai";
import { SpeakingFeedback, WritingFeedback } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const evaluateSpeaking = async (transcript: string): Promise<SpeakingFeedback> => {
    // FIX: Simplified prompt and added responseSchema for robust JSON handling.
    const prompt = `
        You are an expert IELTS examiner. Analyze the following speech transcript based on the official IELTS Speaking band descriptors. Provide a detailed evaluation for each category and an improved model answer.

        Transcript: "${transcript}"
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
          estimatedBand: { type: Type.NUMBER, description: "Estimated IELTS band score, e.g., 6.5" },
          fluency: { type: Type.STRING, description: "Detailed feedback on fluency and coherence." },
          lexicalResource: { type: Type.STRING, description: "Detailed feedback on vocabulary." },
          grammaticalRange: { type: Type.STRING, description: "Detailed feedback on grammar." },
          pronunciation: { type: Type.STRING, description: "General feedback on pronunciation based on the text." },
          modelAnswer: { type: Type.STRING, description: "An improved, Band 8+ version of the user's answer." },
          vocabularySuggestions: {
            type: Type.ARRAY,
            description: "Suggestions for better vocabulary.",
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                definition: { type: Type.STRING },
              },
              required: ['word', 'definition'],
            },
          },
        },
        required: [
          'estimatedBand',
          'fluency',
          'lexicalResource',
          'grammaticalRange',
          'pronunciation',
          'modelAnswer',
          'vocabularySuggestions',
        ],
      };

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema,
                thinkingConfig: { thinkingBudget: 32768 }
            }
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as SpeakingFeedback;
    } catch (error) {
        console.error("Error evaluating speaking:", error);
        throw new Error("Failed to get evaluation from AI.");
    }
};

export const textToSpeech = async (text: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                // FIX: Used Modality enum instead of string literal for type safety.
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Zephyr' }, // A clear, standard English voice
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) throw new Error("No audio data received.");
        return base64Audio;
    } catch (error) {
        console.error("Error generating speech:", error);
        throw new Error("Failed to generate audio.");
    }
};

export const generateListeningTask = async () => {
    // FIX: Simplified prompt and added responseSchema for robust JSON handling.
    const prompt = `
        Create a short IELTS-style listening task. It should be a monologue about a common topic like a university lecture or a guided tour.
        Provide a script for the audio (around 100 words) and 3 multiple-choice comprehension questions based on it.
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            script: { type: Type.STRING, description: "The audio script for the listening task." },
            questions: {
                type: Type.ARRAY,
                description: "A list of comprehension questions.",
                items: {
                    type: Type.OBJECT,
                    properties: {
                        question: { type: Type.STRING },
                        options: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        },
                        answer: { type: Type.STRING, description: "The correct option from the list." }
                    },
                    required: ['question', 'options', 'answer']
                }
            }
        },
        required: ['script', 'questions']
    };

    const response = await ai.models.generateContent({
        // FIX: Use recommended model alias
        model: "gemini-flash-lite-latest",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema,
        },
    });
    return JSON.parse(response.text.trim());
};

export const getVocabularyList = async () => {
    // FIX: Simplified prompt and added responseSchema for robust JSON handling.
    const prompt = `
      Generate a list of 5 advanced (Band 8+) vocabulary words relevant to common IELTS topics (e.g., environment, technology, society).
      For each word, provide a synonym and an example sentence.
    `;

    const responseSchema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            synonym: { type: Type.STRING },
            example: { type: Type.STRING },
          },
          required: ['word', 'synonym', 'example'],
        },
      };

     const response = await ai.models.generateContent({
        // FIX: Use recommended model alias
        model: "gemini-flash-lite-latest",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema,
        },
    });
    return JSON.parse(response.text.trim());
};

export const generateWritingTask = async (taskType: 1 | 2): Promise<string> => {
    const prompt = `
      Generate a random, realistic IELTS Writing Task ${taskType} prompt.
      For Task 1, describe a chart, graph, table, or diagram.
      For Task 2, present an opinion, problem, or argument to discuss.
    `;
     const response = await ai.models.generateContent({
        model: "gemini-flash-lite-latest",
        contents: prompt,
    });
    return response.text.trim();
};

export const evaluateWriting = async (prompt: string, essay: string, taskType: 1 | 2): Promise<WritingFeedback> => {
    const evaluationPrompt = `
      You are an expert IELTS examiner. Analyze the following essay written for the given prompt based on the official IELTS Writing band descriptors for Task ${taskType}.
      Provide a detailed evaluation for each category and an improved model answer.

      Prompt: "${prompt}"
      Essay: "${essay}"
    `;

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            estimatedBand: { type: Type.NUMBER, description: "Estimated IELTS band score, e.g., 6.5" },
            taskAchievement: { type: Type.STRING, description: `Detailed feedback on Task ${taskType === 1 ? 'Achievement' : 'Response'}.` },
            coherenceAndCohesion: { type: Type.STRING, description: "Detailed feedback on coherence and cohesion." },
            lexicalResource: { type: Type.STRING, description: "Detailed feedback on vocabulary." },
            grammaticalRangeAndAccuracy: { type: Type.STRING, description: "Detailed feedback on grammar." },
            modelAnswer: { type: Type.STRING, description: "An improved, Band 8+ version of the user's essay." },
        },
        required: [
            'estimatedBand',
            'taskAchievement',
            'coherenceAndCohesion',
            'lexicalResource',
            'grammaticalRangeAndAccuracy',
            'modelAnswer',
        ],
    };

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: evaluationPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema,
                thinkingConfig: { thinkingBudget: 32768 }
            }
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as WritingFeedback;
    } catch (error) {
        console.error("Error evaluating writing:", error);
        throw new Error("Failed to get writing evaluation from AI.");
    }
};