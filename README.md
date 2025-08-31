This is a [Plasmo extension](https://docs.plasmo.com/) project bootstrapped with [`plasmo init`](https://www.npmjs.com/package/plasmo).

## Getting Started

First, run the development server:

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
├── popup.tsx      # Extension popup UI
├── background.ts  # Background script for extension logic
├── content.ts     # Content script that runs on web pages
└── index.ts       # Main entry point and exports
```

The extension includes:
- **Background Script**: Handles extension lifecycle and messaging
- **Content Script**: Injects into web pages and communicates with background
- **Popup**: User interface for the extension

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

## Submit to the webstores

The easiest way to deploy your Plasmo extension is to use the built-in [bpp](https://bpp.browser.market) GitHub action. Prior to using this action however, make sure to build your extension and upload the first version to the store to establish the basic credentials. Then, simply follow [this setup instruction](https://docs.plasmo.com/framework/workflows/submit) and you should be on your way for automated submission!
