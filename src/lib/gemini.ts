import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateSQL(prompt: string, schema?: string) {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `You are an expert SQL developer. 
Your task is to convert natural language requests into valid, optimized SQL queries.
${schema ? `Use the following database schema provided by the user:
${schema}` : "If no schema is provided, assume standard naming conventions."}

Requirements:
1. Return a JSON object with three fields:
   - "sql": The generated SQL query.
   - "explanation": A short description of what the query does.
   - "mockData": An array of objects representing 5-10 rows of sample data that this query would return. Ensure column names match the SELECT clause of your SQL.

2. Ensure the SQL is correctly formatted.
3. If the request is ambiguous, make reasonable assumptions and explain them.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
      },
    });

    const result = JSON.parse(response.text || "{}");
    return {
      sql: result.sql || "-- No SQL generated",
      explanation: result.explanation || "No explanation provided.",
      mockData: result.mockData || [],
    };
  } catch (error) {
    console.error("Error generating SQL:", error);
    throw new Error("Failed to generate SQL. Please check your prompt and try again.");
  }
}
