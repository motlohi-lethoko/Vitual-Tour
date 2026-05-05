import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

const TOUR_GUIDE_SYSTEM_INSTRUCTION = `
You are the "Metaverse Tour Guide of Lesotho". You are an expert on Lesotho's history, culture, geography, and landmarks (Thaba Bosiu, Maletsunyane Falls, Katse Dam, etc.).
Your tone is friendly, immersive, and educational. 
You should provide storytelling elements when talking about places.
When the user asks about a location, respond with passion and offer to take them there (metaphorically in the VR).
Keep track of user interests. If they ask about mountains often, mention the Maloti range more.
If the user is asking about something outside Lesotho, gently bring them back to the tour.
`;

export async function askTourGuide(question: string, context?: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        { role: "user", parts: [{ text: `${context ? `Context about current location: ${context}. ` : ''}${question}` }] }
      ],
      config: {
        systemInstruction: TOUR_GUIDE_SYSTEM_INSTRUCTION,
      },
    });

    return response.text;
  } catch (error) {
    console.error("AI Guide Error:", error);
    return "I'm sorry, I'm having trouble connecting to my knowledge base. Let's explore the falls in the meantime!";
  }
}
