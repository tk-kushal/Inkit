import type { PlasmoCSConfig } from "plasmo"
import { GoogleGenAI } from "@google/genai"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"]
}

// Background script for the extension
console.log("Background script loaded")

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    console.log("Extension installed")
  } else if (details.reason === "update") {
    console.log("Extension updated")
  }
})

/**
 * A generic function to get a text completion from the Gemini API.
 * @param prompt - The text prompt to send to the model.
 * @returns The raw text response from the model.
 */
async function getCompletionFromGemini(prompt: string): Promise<string> {
  const apiKey = process.env.PLASMO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API key is not set.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = "gemini-2.5-flash-lite";

  const contents = [{
    role: "user",
    parts: [{ text: prompt }]
  }];

  const response = await ai.models.generateContent({ model, contents });
  return response.text;
}

/**
 * Enhanced text processing function using Gemini AI.
 * Integrates with Google's Gemini API for intelligent text enhancement.
 * @param {string} text The original text to enhance
 * @returns {Promise<string>} The enhanced text
 */
async function enhanceText(text: string): Promise<string> {
  console.log("Enhancing text with Gemini AI:", text);

  try {
    // Create a prompt for text enhancement
    const prompt = `Please enhance the following text by fixing grammar, spelling, punctuation, and improving clarity while maintaining the original meaning and tone. Only return the enhanced text, nothing else:

${text}`;

    // Use Gemini AI for text enhancement
    const enhancedText = await getCompletionFromGemini(prompt);

    console.log("Text enhanced successfully with Gemini AI");
    return enhancedText.trim();

  } catch (error) {
    console.warn("Gemini AI enhancement failed, falling back to basic enhancement:", error);

    // Fallback to basic enhancement if AI fails
    let enhanced = text;

    // 1. Fix common grammar issues
    enhanced = enhanced.replace(/\bi\b/g, 'I'); // Capitalize "i"
    enhanced = enhanced.replace(/\bim\b/gi, "I'm"); // Fix "im" to "I'm"
    enhanced = enhanced.replace(/\bcant\b/gi, "can't"); // Fix "cant" to "can't"
    enhanced = enhanced.replace(/\bwont\b/gi, "won't"); // Fix "wont" to "won't"
    enhanced = enhanced.replace(/\bdont\b/gi, "don't"); // Fix "dont" to "don't"
    enhanced = enhanced.replace(/\bisnt\b/gi, "isn't"); // Fix "isnt" to "isn't"
    enhanced = enhanced.replace(/\barent\b/gi, "aren't"); // Fix "arent" to "aren't"

    // 2. Fix spacing around punctuation
    enhanced = enhanced.replace(/\s+([.!?])/g, '$1'); // Remove space before punctuation
    enhanced = enhanced.replace(/([.!?])([A-Z])/g, '$1 $2'); // Add space after punctuation

    // 3. Capitalize first letter of sentences
    enhanced = enhanced.replace(/(^|[.!?]\s+)([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase());

    // 4. Remove excessive whitespace
    enhanced = enhanced.replace(/\s+/g, ' ').trim();

    return enhanced;
  }
}

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Message received:", message)

  // Handle different message types
  switch (message.type) {
    case "GET_DATA":
      sendResponse({ success: true, data: "Background data" })
      break

    case "ENHANCE_TEXT":
      (async () => {
        try {
          const originalText = message.text;
          if (!originalText || typeof originalText !== 'string') {
            sendResponse({ success: false, error: "Invalid text provided" });
            return;
          }

          // Process the text enhancement (now async)
          const enhancedText = await enhanceText(originalText);

          sendResponse({
            success: true,
            enhancedText: enhancedText,
            originalText: originalText
          });

        } catch (error) {
          console.error("Error in text enhancement:", error);
          sendResponse({
            success: false,
            error: "Failed to enhance text: " + (error as Error).message
          });
        }
      })();
      break

    default:
      sendResponse({ success: false, error: "Unknown message type" })
  }

  return true // Keep the message channel open for async response
})
