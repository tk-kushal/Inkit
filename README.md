# Inkit - AI-Powered Text Enhancement Extension

> **⚠️ EXPERIMENTAL EXTENSION** - This is a proof-of-concept extension for AI-powered text enhancement. Use at your own risk.

This is a [Plasmo extension](https://docs.plasmo.com/) that provides intelligent text enhancement using Google's Gemini AI API. It automatically detects text input fields on web pages and offers to enhance your writing with grammar, spelling, and clarity improvements.

## Features

- **🤖 AI-Powered Enhancement**: Uses Google Gemini AI for intelligent text improvement
- **🔍 Smart Detection**: Automatically detects text input fields across different websites
- **📝 Grammar & Style**: Fixes grammar, spelling, punctuation, and improves clarity
- **🎯 Universal Compatibility**: Works with standard inputs, textareas, and contentEditable elements
- **⚡ Real-time Processing**: Enhances text as you type with minimal delay
- **🔄 Fallback System**: Includes basic text enhancement rules when AI is unavailable

## Prerequisites

Before using this extension, you'll need:
1. **Google Gemini API Key**: Get your free API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
2. **Environment Setup**: Create a `.env` file in your project root with:
   ```env
   PLASMO_PUBLIC_GEMINI_API_KEY=your_actual_api_key_here
   ```

## Getting Started

First, set up your environment variables as described above, then run the development server:

```bash
pnpm dev
# or
npm run dev
```

Open your browser and load the appropriate development build. For example, if you are developing for the chrome browser, using manifest v3, use: `build/chrome-mv3-dev`.

You can start editing the popup by modifying `src/popup.tsx`. It should auto-update as you make changes. 

## Project Structure

```
src/
├── popup.tsx      # Extension popup UI and settings
├── background.ts  # Background script with Gemini AI integration
├── content.ts     # Content script for text field detection and enhancement
└── index.ts       # Main entry point and exports
```

The extension includes:
- **Background Script**: Handles Gemini AI API calls, text enhancement processing, and extension lifecycle
- **Content Script**: Automatically detects text input fields, shows enhancement button, and handles text replacement
- **Popup**: User interface for extension settings and status
- **AI Integration**: Google Gemini 2.5 Flash Lite model for intelligent text enhancement
- **Fallback System**: Basic text enhancement rules when AI services are unavailable

To add an options page, simply add a `src/options.tsx` file with a react component default exported.

For further guidance, [visit our Documentation](https://docs.plasmo.com/)

## Making production build

Run the following:

```bash
pnpm build
# or
npm run build
```

This should create a production bundle for your extension, ready to be zipped and published to the stores.

## Usage

1. **Install the extension** in your browser
2. **Configure your API key** in the extension popup
3. **Navigate to any website** with text input fields
4. **Focus on a text field** - an "Enhance" button will appear
5. **Click "Enhance"** to process your text with AI
6. **Review and accept** the enhanced text

## Limitations & Warnings

⚠️ **This is an experimental extension with the following limitations:**

- **API Dependencies**: Requires Google Gemini API key and internet connection
- **Rate Limits**: Subject to Google's API usage limits and quotas
- **Text Processing**: May occasionally produce unexpected results
- **Browser Compatibility**: Tested primarily on Chrome/Chromium-based browsers
- **Privacy**: Text is sent to Google's servers for processing
- **No Guarantees**: This is a proof-of-concept and may have bugs or issues

## Contributing

This is an experimental project. Contributions are welcome but please note:
- Test thoroughly before submitting changes
- Follow existing code patterns and error handling
- Consider the experimental nature when adding features

## Submit to the webstores

> **⚠️ Note**: As this is an experimental extension, consider carefully whether you want to publish it to web stores. The experimental nature means it may not be suitable for general distribution.

The easiest way to deploy your Plasmo extension is to use the built-in [bpp](https://bpp.browser.market) GitHub action. Prior to using this action however, make sure to build your extension and upload the first version to the store to establish the basic credentials. Then, simply follow [this setup instruction](https://docs.plasmo.com/framework/workflows/submit) and you should be on your way for automated submission!

## License

This is an experimental project. Use at your own risk.
