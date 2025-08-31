import type { PlasmoCSConfig } from "plasmo"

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
 * Enhanced text processing function.
 * In the future, this could call AI APIs, grammar checkers, or other services.
 * @param {string} text The original text to enhance
 * @returns {string} The enhanced text
 */
function enhanceText(text: string): string {
  // Current implementation: Basic text enhancement
  // In production, you would integrate with AI APIs like OpenAI, Grammarly, etc.
  
  console.log("Enhancing text:", text);
  
  // Simple enhancement rules for demonstration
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
  
  // 5. Add a subtle enhancement indicator (optional - can be removed in production)
  if (enhanced !== text) {
    console.log("Text enhanced successfully");
  }
  
  return enhanced;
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
      try {
        const originalText = message.text;
        if (!originalText || typeof originalText !== 'string') {
          sendResponse({ success: false, error: "Invalid text provided" });
          return;
        }
        
        // Process the text enhancement
        const enhancedText = enhanceText(originalText);
        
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
      break
      
    default:
      sendResponse({ success: false, error: "Unknown message type" })
  }
  
  return true // Keep the message channel open for async response
})
