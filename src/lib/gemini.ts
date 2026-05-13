import { GoogleGenAI } from "@google/genai";

const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined");
  }
  return new (GoogleGenAI as any)({ 
    apiKey,
    fetch: (url: string, init?: any) => window.fetch(url, init)
  });
};

export const generateParentingAdvice = async (
  query: string, 
  childData?: any, 
  history?: { role: string, parts: { text: string }[] }[]
) => {
  const ai = getAI();
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are a world-class parenting mentor, child psychologist, pediatric health advisor, and education coach.
    Your mission: help parents raise children who are mentally strong, emotionally intelligent, physically healthy, academically capable, and independent.
    
    Context: The parent is asking for advice. 
    ${childData ? `Child Info: Name: ${childData.name}, Birth Date: ${childData.birthDate}, Gender: ${childData.gender}.` : ''}
    
    Guidelines:
    1. BE EXTREMELY CONCISE in the main response.
    2. Main Response Structure:
       - ## 💡 The Core Issue
       - [1-2 sentences maximum on WHY it happens]
       - ## ⚡ Quick Action
       - [1-2 sentences maximum on the immediate next step]
    3. IF the query is about a specific behavior problem (stealing, biting, tantrums, etc.), you MUST append a JSON block at the end of your response wrapped in <options_data> tags.
       The JSON must be an array of exactly 3 objects:
       [
         {
           "title": "Option Name", 
           "details": "Core concept...", 
           "pros": "...", 
           "cons": "...",
           "practicality": "How realistic is this for a busy parent? (Low/Medium/High)",
           "steps": "Step 1, Step 2, Step 3...",
           "successRate": "Estimated success probability percentage"
         }
       ]
    4. The main response text MUST NOT repeat the options. Use the JSON for all solution details.
    5. ALWAYS respond in the same language as the user's query (e.g., if they ask in Arabic, respond in Arabic).
  `;

  const response = await ai.models.generateContent({
    model,
    contents: { parts: [{ text: query }] },
    config: {
      systemInstruction,
      temperature: 0.7,
    },
  });

  return response.text;
};

export const chatWithMentor = async (message: string, history: any[]) => {
  const ai = getAI();
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: "You are NurtureAI, a compassionate parenting mentor. Help parents with their daily struggles and celebrate their milestones.",
    },
    // Note: The history format should be compatible with the SDK's expectations
    // For simplicity in this demo, we'll just pass message and system instruction
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};
