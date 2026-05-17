import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function testModel() {
    try {
        console.log("Testing gemini-2.5-flash...");
        const result = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Hi"
        });
        console.log("Success! Response:", result.text);
    } catch (e) {
        console.error("Error with gemini-2.5-flash:", e.message);
    }
}

testModel();
