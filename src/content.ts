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
let retryCount = 0;
let lastRequestText = '';
const MAX_RETRIES = 2;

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

  // Check contentEditable elements - simplified like the original
  if (element.isContentEditable) {
    return true; // The original code was much simpler and just checked isContentEditable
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
 * Simplified version that matches the original working code.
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

// Simple click detection - only hide button when clicking outside
document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  
  // Ignore clicks on the enhance button itself
  if (enhanceButton && (target === enhanceButton || enhanceButton.contains(target))) {
    return;
  }
  
  // Hide button when clicking outside text fields
  setTimeout(() => {
    if (!document.activeElement || !isValidTextInput(document.activeElement as HTMLElement)) {
      hideEnhanceButton();
    }
  }, 50);
});

// Hide button when losing focus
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
  
  button.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Prevent multiple clicks during processing
    if (isProcessing) {
      console.log('⏳ Already processing, ignoring click...');
      return;
    }
    
    enhanceAndReplaceText();
  });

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
      <div style="
        width: 14px; 
        height: 14px; 
        border: 2px solid rgba(255,255,255,0.3); 
        border-top: 2px solid #fff; 
        border-radius: 50%; 
        animation: inkitSpin 0.8s linear infinite;
        margin-right: 2px;
      "></div>
      Processing...
    `;
    enhanceButton.style.background = 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)';
    enhanceButton.style.cursor = 'not-allowed';
    enhanceButton.style.transform = 'none';
    enhanceButton.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.3)';

    // Add enhanced spin animation if not already present
    if (!document.getElementById('inkit-animations')) {
      const style = document.createElement('style');
      style.id = 'inkit-animations';
      style.textContent = `
        @keyframes inkitSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes inkitPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        @keyframes inkitShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-2px); }
          75% { transform: translateX(2px); }
        }
      `;
      document.head.appendChild(style);
    }
  } else {
    enhanceButton.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L15.09 8.26L22 9L17 14L18.18 21L12 17.77L5.82 21L7 14L2 9L8.91 8.26L12 2Z" fill="currentColor"/>
      </svg>
      Enhance
    `;
    enhanceButton.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    enhanceButton.style.cursor = 'pointer';
    enhanceButton.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
  }
};

/**
 * Shows error state on the button
 */
const setButtonError = (error: string, canRetry: boolean = false) => {
  if (!enhanceButton) return;

  const retryText = canRetry && retryCount < MAX_RETRIES ? 'Retry' : 'Error';
  const retryIcon = canRetry && retryCount < MAX_RETRIES 
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
         <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" fill="currentColor"/>
       </svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
         <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/>
       </svg>`;

  enhanceButton.innerHTML = `${retryIcon} ${retryText}`;
  enhanceButton.style.background = canRetry && retryCount < MAX_RETRIES 
    ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
    : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
  enhanceButton.style.cursor = 'pointer';
  enhanceButton.style.animation = 'inkitShake 0.5s ease-in-out';
  enhanceButton.style.boxShadow = canRetry && retryCount < MAX_RETRIES
    ? '0 4px 12px rgba(245, 158, 11, 0.4)'
    : '0 4px 12px rgba(239, 68, 68, 0.4)';

  // Show error tooltip
  showErrorTooltip(error);

  // Reset to normal state after 4 seconds if not retryable
  if (!canRetry || retryCount >= MAX_RETRIES) {
    setTimeout(() => {
      if (enhanceButton && !isProcessing) {
        setButtonProcessing(false);
        enhanceButton.style.animation = '';
        retryCount = 0; // Reset retry count
      }
    }, 4000);
  }
};

/**
 * Shows success state on the button
 */
const setButtonSuccess = () => {
  if (!enhanceButton) return;

  const originalContent = enhanceButton.innerHTML;
  enhanceButton.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor"/>
    </svg>
    Enhanced!
  `;
  enhanceButton.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
  enhanceButton.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.4)';

  // Reset to normal state after 2 seconds
  setTimeout(() => {
    if (enhanceButton && !isProcessing) {
      setButtonProcessing(false);
    }
  }, 2000);
};

/**
 * Shows error tooltip near the button
 */
const showErrorTooltip = (error: string) => {
  // Remove existing tooltip
  const existingTooltip = document.getElementById('inkit-error-tooltip');
  if (existingTooltip) {
    existingTooltip.remove();
  }

  const tooltip = document.createElement('div');
  tooltip.id = 'inkit-error-tooltip';
  tooltip.textContent = error.length > 50 ? error.substring(0, 50) + '...' : error;
  
  tooltip.style.cssText = `
    position: absolute;
    z-index: 1000000;
    background: #1f2937;
    color: #f9fafb;
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 11px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    max-width: 200px;
    word-wrap: break-word;
    animation: inkitPulse 2s ease-in-out;
  `;

  // Position tooltip above the button
  if (enhanceButton) {
    const rect = enhanceButton.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    
    tooltip.style.top = `${rect.top + scrollTop - 40}px`;
    tooltip.style.left = `${rect.left + scrollLeft}px`;
    
    document.body.appendChild(tooltip);
    
    // Remove tooltip after 5 seconds
    setTimeout(() => {
      if (tooltip && tooltip.parentNode) {
        tooltip.remove();
      }
    }, 5000);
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
  
  // Check if this is a retry of the same text
  const isRetry = lastRequestText === originalText && retryCount > 0;
  if (!isRetry) {
    retryCount = 0; // Reset retry count for new text
    lastRequestText = originalText;
  }
  
  try {
    console.log('📤 Sending to background script...');
    
    // Add timeout for the request
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout - please try again')), 30000);
    });
    
    // Step 2: PROCESS the text by sending it to background script
    const responsePromise = chrome.runtime.sendMessage({ 
      type: "ENHANCE_TEXT", 
      text: originalText 
    });
    
    const response = await Promise.race([responsePromise, timeoutPromise]);
    
    console.log('📥 Background response:', response);
    
    if (response && response.success) {
      const newText = response.enhancedText;
      
      // Check if the text was actually enhanced
      if (!newText || newText.trim() === originalText.trim()) {
        console.warn('⚠️ No enhancement detected, text unchanged');
        setButtonError('No changes needed');
        retryCount = 0; // Reset retry count
        return;
      }
      
      console.log('✨ Enhancement result:', originalText, '->', newText);
      
      // Step 3: REPLACE the content with the processed text using enhanced methods
      try {
        if (isInputField) {
          console.log('🔧 Using input field replacement...');
          await replaceInputFieldText(target as HTMLInputElement, newText);
        } else if (target.isContentEditable) {
          console.log('🔧 Using contentEditable replacement...');
          await replaceContentEditableText(target, newText);
        }
        
        // Verify the replacement was successful
        const finalText = isInputField 
          ? (target as HTMLInputElement).value 
          : target.textContent;
        
        console.log('🔍 Final verification - text is now:', finalText);
        
        if (finalText && finalText.trim() === newText.trim()) {
          console.log('🎉 Text enhanced and replaced successfully!');
          setButtonSuccess();
          retryCount = 0; // Reset retry count on success
        } else {
          console.warn('⚠️ Text replacement may have failed');
          retryCount++;
          setButtonError('Replacement failed', retryCount < MAX_RETRIES);
        }
        
      } catch (replacementError) {
        console.error('💥 Error during text replacement:', replacementError);
        retryCount++;
        setButtonError('Failed to replace text', retryCount < MAX_RETRIES);
      }
      
    } else if (response && response.error) {
      console.error("❌ Text enhancement failed:", response.error);
      
      // Provide user-friendly error messages and determine if retryable
      let errorMessage = 'Enhancement failed';
      let canRetry = false;
      
      if (response.error.includes('API key')) {
        errorMessage = 'API key not configured';
        canRetry = false; // Don't retry for configuration issues
      } else if (response.error.includes('network') || response.error.includes('fetch')) {
        errorMessage = 'Network error - try again';
        canRetry = true;
      } else if (response.error.includes('quota') || response.error.includes('limit')) {
        errorMessage = 'Rate limit reached';
        canRetry = false; // Don't retry for rate limits
      } else if (response.error.includes('Invalid text')) {
        errorMessage = 'Invalid text provided';
        canRetry = false; // Don't retry for invalid input
      } else {
        // Generic error, might be temporary
        canRetry = true;
      }
      
      if (canRetry) retryCount++;
      setButtonError(errorMessage, canRetry && retryCount < MAX_RETRIES);
    } else {
      console.error("❌ Invalid response from background script");
      retryCount++;
      setButtonError('Invalid response', retryCount < MAX_RETRIES);
    }
    
  } catch (error) {
    console.error("💥 Error enhancing text:", error);
    
    // Handle different types of errors
    let errorMessage = 'Unknown error occurred';
    let canRetry = false;
    
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        errorMessage = 'Request timeout';
        canRetry = true;
      } else if (error.message.includes('Extension context invalidated')) {
        errorMessage = 'Extension needs reload';
        canRetry = false;
      } else if (error.message.includes('network')) {
        errorMessage = 'Network error';
        canRetry = true;
      } else {
        errorMessage = error.message.length > 30 
          ? error.message.substring(0, 30) + '...'
          : error.message;
        canRetry = true; // Most errors could be temporary
      }
    } else {
      canRetry = true; // Unknown errors might be temporary
    }
    
    if (canRetry) retryCount++;
    setButtonError(errorMessage, canRetry && retryCount < MAX_RETRIES);
    
  } finally {
    // Only reset processing state if we're not showing an error or success state
    setTimeout(() => {
      if (isProcessing) {
        setButtonProcessing(false);
      }
      lockedElement = null;
    }, 100);
    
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
