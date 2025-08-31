import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  all_frames: true,
  run_at: "document_start"
}

// Content script that runs on web pages
console.log("Inkit text enhancement loaded on:", window.location.href)

// --- Core Text Enhancement System ---

// Global variable to store the last valid text input field the user focused on
let lastFocusedElement: HTMLElement | null = null;
let enhanceButton: HTMLElement | null = null;
let isProcessing = false;
let mutationObserver: MutationObserver | null = null;
let lockedElement: HTMLElement | null = null;

// Array of input types that the script should ignore
const ignoredInputTypes = [
  'file', 'checkbox', 'radio', 'button', 'submit', 
  'reset', 'range', 'color', 'date', 'month', 'week', 
  'time', 'datetime-local', 'hidden'
];

// Enhanced selectors for modern web apps like WhatsApp, Discord, Slack, etc.
const modernTextFieldSelectors = [
  // WhatsApp Web message input
  '[contenteditable="true"][data-tab]',
  '[contenteditable="true"][role="textbox"]',
  '[contenteditable="true"].selectable-text',
  // Discord message input
  '[contenteditable="true"][role="textbox"]',
  // Slack message input
  '[contenteditable="true"][data-qa="message_input"]',
  // Twitter compose
  '[contenteditable="true"][data-testid]',
  // Gmail compose
  '[contenteditable="true"][role="textbox"]',
  // Generic contentEditable
  '[contenteditable="true"]',
  // Standard inputs
  'input[type="text"]',
  'input[type="email"]', 
  'input[type="search"]',
  'input:not([type])',
  'textarea'
];

/**
 * Enhanced function to check if an element is a valid text input
 */
function isValidTextInput(element: HTMLElement): boolean {
  if (!element) return false;

  // Check for ignored input types
  if (element.tagName === 'INPUT') {
    const inputType = (element as HTMLInputElement).type;
    if (ignoredInputTypes.includes(inputType)) {
      return false;
    }
  }

  // Check standard input fields
  const isStandardInput = element.tagName === 'INPUT' || element.tagName === 'TEXTAREA';
  if (isStandardInput) return true;

  // Check contentEditable elements
  if (element.isContentEditable) {
    // Additional checks for better detection
    const hasTextRole = element.getAttribute('role') === 'textbox';
    const hasContentEditable = element.getAttribute('contenteditable') === 'true';
    const isNotReadonly = !element.hasAttribute('readonly') && element.getAttribute('aria-readonly') !== 'true';
    
    // Check if it's likely a text input area (not just any contentEditable)
    const hasMinHeight = element.offsetHeight > 20; // Reasonable height for text input
    const hasTextContent = element.textContent !== null;
    
    return hasContentEditable && isNotReadonly && hasMinHeight && hasTextContent;
  }

  return false;
}

/**
 * Enhanced function to find text input elements using multiple strategies
 */
function findTextInputInArea(area: Element): HTMLElement | null {
  // Try modern selectors first
  for (const selector of modernTextFieldSelectors) {
    try {
      const element = area.querySelector(selector) as HTMLElement;
      if (element && isValidTextInput(element)) {
        return element;
      }
    } catch (e) {
      // Continue if selector is invalid
    }
  }

  // Fallback: check all elements in the area
  const walker = document.createTreeWalker(
    area,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) => {
        const element = node as HTMLElement;
        return isValidTextInput(element) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    }
  );

  return walker.nextNode() as HTMLElement | null;
}

/**
 * Event listener that runs on the entire page to track the last focused element.
 * Enhanced version that handles modern web apps like WhatsApp.
 */
document.addEventListener('focusin', (event) => {
  const target = event.target as HTMLElement;
  
  if (isValidTextInput(target)) {
    lastFocusedElement = target;
    showEnhanceButton(target);
    console.log('Detected text input:', target);
  } else {
    hideEnhanceButton();
  }
});

// Enhanced click detection for dynamic content
document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  
  // Ignore clicks on the enhance button itself
  if (enhanceButton && (target === enhanceButton || enhanceButton.contains(target))) {
    return;
  }
  
  // Check if clicked element or its parent is a text input
  let element = target;
  let depth = 0;
  const maxDepth = 5; // Prevent infinite loops
  
  while (element && depth < maxDepth) {
    if (isValidTextInput(element)) {
      lastFocusedElement = element;
      showEnhanceButton(element);
      console.log('Detected text input via click:', element);
      return;
    }
    
    // Check if this element contains a text input
    const textInput = findTextInputInArea(element);
    if (textInput) {
      lastFocusedElement = textInput;
      showEnhanceButton(textInput);
      console.log('Detected text input in area:', textInput);
      return;
    }
    
    element = element.parentElement as HTMLElement;
    depth++;
  }
  
  // Small delay to allow other focus events to fire first
  setTimeout(() => {
    if (!document.activeElement || !isValidTextInput(document.activeElement as HTMLElement)) {
      hideEnhanceButton();
    }
  }, 50);
});

// Hide button when clicking outside text fields
document.addEventListener('focusout', (event) => {
  // Small delay to prevent button from disappearing when clicking the enhance button
  setTimeout(() => {
    if (!document.activeElement || 
        (document.activeElement !== lastFocusedElement && 
         document.activeElement !== enhanceButton)) {
      hideEnhanceButton();
    }
  }, 100);
});

/**
 * Enhanced text extraction from contentEditable elements
 */
function extractTextFromContentEditable(element: HTMLElement): string {
  // Method 1: Try innerText first (preserves line breaks)
  if (element.innerText !== undefined) {
    return element.innerText;
  }
  
  // Method 2: Use textContent as fallback
  if (element.textContent !== null) {
    return element.textContent;
  }
  
  // Method 3: For complex nested structures, extract text manually
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null
  );
  
  let text = '';
  let node;
  while (node = walker.nextNode()) {
    text += node.textContent;
  }
  
  return text;
}

/**
 * Direct replacement for input fields - no clipboard complexity
 */
async function replaceInputFieldText(input: HTMLInputElement, newText: string): Promise<void> {
  console.log('🔄 Starting direct replacement for input field');
  console.log('📝 Original text:', input.value);
  console.log('✨ Enhanced text:', newText);

  try {
    // Step 1: Focus and select all text
    input.focus();
    input.select();
    console.log('🎯 Selected input text:', input.value);

    // Step 2: Direct replacement - most reliable method
    input.value = newText;
    input.selectionStart = newText.length;
    input.selectionEnd = newText.length;

    // Step 3: Dispatch proper events for frameworks
    input.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    input.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));

    console.log('🎉 Input field text replaced successfully');
    console.log('🔍 Final text:', input.value);

  } catch (error) {
    console.error('💥 Error in input replacement:', error);
  }
}

/**
 * Grammarly-style replacement for contentEditable elements
 * This approach copies text to clipboard and uses native paste, which works reliably with React
 */
async function replaceContentEditableText(element: HTMLElement, newText: string): Promise<void> {
  console.log('🔄 Starting Grammarly-style replacement for contentEditable');
  console.log('📝 Original text:', element.textContent);
  console.log('✨ Enhanced text:', newText);
  
  try {
    // Step 1: Focus the element and ensure it's the active element
    element.focus();
    
    // Wait a bit for focus to settle
    await new Promise(resolve => setTimeout(resolve, 50));
    
    // Double-check focus is maintained
    if (document.activeElement !== element) {
      console.log('⚠️ Element lost focus, refocusing...');
      element.focus();
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    console.log('👆 Element focused, active element:', document.activeElement);

    // Step 2: Clear any existing selection and establish new selection
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
    }
    
    // Create a new range that covers the entire element content
    const range = document.createRange();
    range.selectNodeContents(element);
    
    // Apply the selection
    if (selection) {
      selection.addRange(range);
    }
    
    // Verify selection is working
    const selectedText = selection?.toString() || '';
    console.log('🎯 Selection established, selected text:', selectedText);
    console.log('🎯 Selection range count:', selection?.rangeCount || 0);

    // Step 3: Copy enhanced text to clipboard (Grammarly's approach)
    try {
      await navigator.clipboard.writeText(newText);
      console.log('📋 Enhanced text copied to clipboard');
    } catch (clipboardError) {
      console.warn('Clipboard API failed, using fallback:', clipboardError);
      // Fallback: create temporary textarea
      const tempTextarea = document.createElement('textarea');
      tempTextarea.value = newText;
      tempTextarea.style.position = 'fixed';
      tempTextarea.style.left = '-9999px';
      tempTextarea.style.top = '-9999px';
      document.body.appendChild(tempTextarea);
      tempTextarea.select();
      document.execCommand('copy');
      document.body.removeChild(tempTextarea);
      console.log('📋 Enhanced text copied to clipboard via fallback');
    }

    // Step 4: Ensure element is still focused before pasting
    if (document.activeElement !== element) {
      console.log('⚠️ Element lost focus before paste, refocusing...');
      element.focus();
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    // Step 5: Use insertText command instead of paste (more reliable for programmatic insertion)
    const insertSuccess = document.execCommand('insertText', false, newText);
    console.log('📝 InsertText command result:', insertSuccess);

    if (!insertSuccess) {
      // Fallback: try to insert text directly
      console.warn('InsertText command failed, trying direct insertion');
      element.textContent = newText;
      setCaretToEnd(element);
    }

    // Step 6: Dispatch events for frameworks
    element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));

    console.log('🎉 ContentEditable text replaced successfully');
    console.log('🔍 Final text:', element.textContent);
    
  } catch (error) {
    console.error('💥 Error in Grammarly-style replacement:', error);
  }
}





/** Select all text within a contentEditable element */
function selectAllInElement(element: HTMLElement) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Place caret to the end of the contentEditable element */
function setCaretToEnd(element: HTMLElement) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}







/**
 * Mutation observer to handle dynamically added content (like in React apps)
 */
function setupMutationObserver() {
  if (mutationObserver) {
    mutationObserver.disconnect();
  }

  mutationObserver = new MutationObserver((mutations) => {
    let shouldRecheck = false;

    mutations.forEach((mutation) => {
      // Check if new nodes were added that might contain text inputs
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        shouldRecheck = true;
      }
      
      // Check if attributes changed that might affect text input detection
      if (mutation.type === 'attributes') {
        const target = mutation.target as HTMLElement;
        if (target === lastFocusedElement || 
            mutation.attributeName === 'contenteditable' ||
            mutation.attributeName === 'role') {
          shouldRecheck = true;
        }
      }
    });

    if (shouldRecheck) {
      // Debounce the recheck to avoid excessive processing
      setTimeout(() => {
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement && isValidTextInput(activeElement)) {
          if (activeElement !== lastFocusedElement) {
            lastFocusedElement = activeElement;
            showEnhanceButton(activeElement);
          }
        }
      }, 100);
    }
  });

  // Observe the entire document for changes
  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['contenteditable', 'role', 'aria-readonly', 'readonly']
  });
}

/**
 * Creates and styles the enhancement button
 */
const createEnhanceButton = (): HTMLElement => {
  const button = document.createElement("button");
  button.id = "inkit-enhance-button";
  button.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L15.09 8.26L22 9L17 14L18.18 21L12 17.77L5.82 21L7 14L2 9L8.91 8.26L12 2Z" fill="currentColor"/>
    </svg>
    Enhance
  `;

  button.style.cssText = `
    position: absolute;
    z-index: 999999;
    padding: 8px 12px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    border-radius: 20px;
    cursor: pointer;
    font-size: 12px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-weight: 500;
    display: none;
    align-items: center;
    gap: 6px;
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    transition: all 0.2s ease;
    user-select: none;
    backdrop-filter: blur(8px);
  `;

  // Add hover effects
  button.addEventListener('mouseenter', () => {
    if (!isProcessing) {
      button.style.transform = 'translateY(-2px)';
      button.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
    }
  });

  button.addEventListener('mouseleave', () => {
    if (!isProcessing) {
      button.style.transform = 'translateY(0)';
      button.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
    }
  });

  // Prevent losing focus when pressing the button and lock current target
  button.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (lastFocusedElement && document.contains(lastFocusedElement)) {
      lockedElement = lastFocusedElement;
    }
  });
  
  button.addEventListener("click", enhanceAndReplaceText);

  return button;
};

/**
 * Shows the enhance button positioned near the focused element
 */
const showEnhanceButton = (element: HTMLElement) => {
  if (!enhanceButton) {
    enhanceButton = createEnhanceButton();
    document.body.appendChild(enhanceButton);
  }

  // Position the button near the focused element
  const rect = element.getBoundingClientRect();
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

  // Position above the element with some padding
  const top = rect.top + scrollTop - 45;
  const left = rect.left + scrollLeft + rect.width - 100; // Align to right side

  enhanceButton.style.top = `${Math.max(10, top)}px`;
  enhanceButton.style.left = `${Math.max(10, Math.min(left, window.innerWidth - 120))}px`;
  enhanceButton.style.display = 'flex';

  // Smooth appearance animation
  setTimeout(() => {
    enhanceButton!.style.opacity = '1';
    enhanceButton!.style.transform = 'scale(1)';
  }, 10);
};

/**
 * Hides the enhance button
 */
const hideEnhanceButton = () => {
  if (enhanceButton && !isProcessing) {
    enhanceButton.style.opacity = '0';
    enhanceButton.style.transform = 'scale(0.9)';
    setTimeout(() => {
      if (enhanceButton) {
        enhanceButton.style.display = 'none';
      }
    }, 200);
  }
};

/**
 * Updates button state during processing
 */
const setButtonProcessing = (processing: boolean) => {
  if (!enhanceButton) return;

  isProcessing = processing;
  if (processing) {
    enhanceButton.innerHTML = `
      <div style="width: 12px; height: 12px; border: 2px solid #fff; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
      Processing...
    `;
    enhanceButton.style.background = 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)';
    enhanceButton.style.cursor = 'not-allowed';

    // Add spin animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
  } else {
    enhanceButton.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L15.09 8.26L22 9L17 14L18.18 21L12 17.77L5.82 21L7 14L2 9L8.91 8.26L12 2Z" fill="currentColor"/>
      </svg>
      Enhance
    `;
    enhanceButton.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    enhanceButton.style.cursor = 'pointer';
  }
};

/**
 * The main function that orchestrates the entire text enhancement process.
 * It uses the saved element reference to perform the enhancement.
 */
async function enhanceAndReplaceText() {
  console.log('🚀 === ENHANCE AND REPLACE START ===');
  
  const active = (document.activeElement as HTMLElement | null);
  const candidate = (lockedElement && document.contains(lockedElement)) ? lockedElement : active;
  const target = (candidate && isValidTextInput(candidate)) ? candidate : lastFocusedElement;

  console.log('🎯 Target resolution:');
  console.log('  - activeElement:', active);
  console.log('  - lockedElement:', lockedElement);
  console.log('  - lastFocusedElement:', lastFocusedElement);
  console.log('  - final target:', target);

  if (!target) {
    console.warn("❌ No text field focused");
    return;
  }
  
  if (isProcessing) {
    console.warn("⏳ Already processing, ignoring...");
    return; // Prevent multiple simultaneous requests
  }
  
  setButtonProcessing(true);
  
  let originalText = '';

  // Step 1: EXTRACT text from the target element using enhanced methods
  const isInputField = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
  
  console.log(`📄 Element type: ${isInputField ? 'INPUT/TEXTAREA' : 'contentEditable'}`);
  console.log('📄 Element details:', {
    tagName: target.tagName,
    isContentEditable: target.isContentEditable,
    className: target.className,
    id: target.id
  });
  
  if (isInputField) {
    originalText = (target as HTMLInputElement).value;
    console.log('📝 Extracted from input field:', originalText);
  } else if (target.isContentEditable) {
    // For contentEditable, try multiple extraction methods
    originalText = extractTextFromContentEditable(target);
    console.log('📝 Extracted from contentEditable:', originalText);
  }
  
  if (!originalText.trim()) {
    console.warn("❌ No text to enhance");
    setButtonProcessing(false);
    lockedElement = null;
    return;
  }
  
  try {
    console.log('📤 Sending to background script...');
    // Step 2: PROCESS the text by sending it to background script
    const response = await chrome.runtime.sendMessage({ 
      type: "ENHANCE_TEXT", 
      text: originalText 
    });
    
    console.log('📥 Background response:', response);
    
      if (response.success) {
      const newText = response.enhancedText;
      console.log('✨ Enhancement result:', originalText, '->', newText);
      
      // Step 3: REPLACE the content with the processed text using enhanced methods
      if (isInputField) {
        console.log('🔧 Using input field replacement...');
        await replaceInputFieldText(target as HTMLInputElement, newText);
      } else if (target.isContentEditable) {
        console.log('🔧 Using contentEditable replacement...');
        await replaceContentEditableText(target, newText);
      }
      
      console.log('🎉 Text enhanced successfully!');
      
      // Verify the result
      const finalText = isInputField 
        ? (target as HTMLInputElement).value 
        : target.textContent;
      console.log('🔍 Final verification - text is now:', finalText);
      
    } else {
      console.error("❌ Text enhancement failed:", response.error);
    }
  } catch (error) {
    console.error("💥 Error enhancing text:", error);
  } finally {
    setButtonProcessing(false);
    lockedElement = null;
    console.log('🏁 === ENHANCE AND REPLACE END ===');
  }
}

// Initialize the enhancement system when DOM is ready
const initializeEnhanceSystem = () => {
  console.log("Inkit text enhancement system initialized");
  
  // Add global styles for better integration
  const style = document.createElement('style');
  style.textContent = `
    #inkit-enhance-button {
      opacity: 0;
      transform: scale(0.9);
    }
  `;
  document.head.appendChild(style);
  
  // Setup mutation observer for dynamic content
  setupMutationObserver();
  
  // Initial scan for existing text inputs (helpful for SPAs)
  setTimeout(() => {
    const activeElement = document.activeElement as HTMLElement;
    if (activeElement && isValidTextInput(activeElement)) {
      lastFocusedElement = activeElement;
      showEnhanceButton(activeElement);
    }
  }, 1000);
};

// Wait for DOM to be ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeEnhanceSystem);
} else {
  initializeEnhanceSystem();
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Content script received message:", message);
  sendResponse({ success: true });
});
