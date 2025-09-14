import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, Message } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A concise, plain-English summary of the log analysis, highlighting the core issue.",
    },
    root_cause_chain: {
      type: Type.ARRAY,
      description: "A chronological sequence of events leading to the root cause. Start from the initial trigger.",
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.INTEGER, description: "Sequential step number." },
          description: { type: Type.STRING, description: "Description of the event or state." },
          type: { type: Type.STRING, description: "Type of node: Event, Process, Condition, or RootCause." },
        },
        required: ["step", "description", "type"],
      },
    },
    error_breakdown: {
      type: Type.ARRAY,
      description: "A list of error categories and their respective counts.",
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: "The name of the error category (e.g., 'Authentication Error', 'Database Timeout')."
          },
          count: {
            type: Type.INTEGER,
            description: "The number of occurrences for this error category."
          },
        },
        required: ["category", "count"],
      },
    },
    recommendations: {
      type: Type.ARRAY,
      description: "A list of actionable recommendations to fix the issues.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER, description: "Unique ID for the recommendation." },
          text: { type: Type.STRING, description: "The recommendation text." },
          is_critical: { type: Type.BOOLEAN, description: "True if this is a critical, high-priority fix." },
        },
        required: ["id", "text", "is_critical"],
      },
    },
  },
  required: ["summary", "root_cause_chain", "error_breakdown", "recommendations"],
};

export const analyzeLogs = async (logContent: string, context?: string): Promise<AnalysisResult> => {
  const contextPrompt = context 
    ? `
For additional context, here is information retrieved from similar past incidents. Use this to inform your analysis and recommendations for the new logs.
---
RETRIEVED CONTEXT:
${context}
---
` 
    : '';

  const prompt = `
    Analyze the following new logs and provide a structured analysis.
    The goal is to identify the root cause of any issues, categorize errors, and suggest solutions.
    ${contextPrompt}
    New Logs to Analyze:
    \`\`\`
    ${logContent}
    \`\`\`

    Provide the output strictly in the specified JSON format. Base your analysis on the "New Logs to Analyze".
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.1, // Set low temperature for more deterministic and consistent output
      },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as AnalysisResult;
  } catch (error) {
    console.error("Error analyzing logs with Gemini:", error);
    throw new Error("Failed to analyze logs. The AI model may be overloaded or the input is invalid.");
  }
};

export async function* continueChatStream(history: Message[], context?: string): AsyncGenerator<string> {
  const systemInstruction = 'You are an expert system administrator and developer. Your goal is to help the user solve technical issues from their logs. Be clear, concise, and provide step-by-step instructions. Ask clarifying questions when needed.';

  // Deep copy of the history to avoid mutating the original array passed from the App state
  const contents = JSON.parse(JSON.stringify(history)).map((msg: Message) => ({
    role: msg.role,
    parts: [{ text: msg.text }],
  }));

  // If context is available, augment the last user message with it.
  if (context && contents.length > 0) {
    const lastMessage = contents[contents.length - 1];
    if (lastMessage.role === 'user') {
      const originalUserText = lastMessage.parts[0].text;
      
      const augmentedPrompt = `
Based on the following historical context, please answer the user's question.
---
RETRIEVED CONTEXT:
${context}
---
USER'S QUESTION: "${originalUserText}"
`;
      
      lastMessage.parts[0].text = augmentedPrompt;
    }
  }

  const stream = await ai.models.generateContentStream({
    model: 'gemini-2.5-flash',
    contents: contents, // This now contains the augmented user message
    config: {
      systemInstruction: systemInstruction,
    }
  });

  for await (const chunk of stream) {
    yield chunk.text;
  }
}