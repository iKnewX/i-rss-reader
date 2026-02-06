# iRSSReader

A modern, fast, and cross-platform RSS feed reader built with Electron, Vite, and TypeScript. Designed for a seamless and localized reading experience.

![Main View](assets/1.main.avif)

## ✨ Features

- **Multi-language Support**: Fully localized in English, Simplified Chinese (简体中文), Traditional Chinese (繁體中文), and Japanese (日本語).
- **Smooth Navigation**: Intuitive flow from Categories to Feeds to Articles.
- **Privacy First**: Local-only data storage by default.
- **Import/Export**: Easily backup or migrate your subscriptions using JSON format.
- **Smart Search**: Quickly find categories, feeds, or specific articles.
- **Built-in Reader**: Clean, distraction-free reading environment with markdown support.
- **Favorites**: Save your favorite articles for offline reading or future reference.
- **Modern UI**: Polished glassmorphism design with smooth transitions and layout responsiveness.

## 🖼️ Screenshots

<p align="center">
  <img src="assets/2.Feeds.avif" width="45%" alt="Feeds View" />
  <img src="assets/3.Articles.avif" width="45%" alt="Articles View" />
</p>
<p align="center">
  <img src="assets/4.Article.avif" width="45%" alt="Article Reader" />
  <img src="assets/5.Settings.avif" width="45%" alt="Settings and Language Selector" />
</p>

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/iKnewX/i-rss-reader.git
   cd i-rss-reader
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the application:
   ```bash
   npm start
   ```

## 🛠️ Build and Distribution

The project uses [Electron Forge](https://www.electronforge.io/) for packaging and making distributables.

### Local Build
```bash
# Package the app
npm run package

# Create installers/zips for the current platform
npm run make
```

## 🌍 Internationalization (i18n)

The application automatically detects your system language but allows manual overrides via the settings menu.

Supported Locales:
- `en` - English
- `zh-CN` - Simplified Chinese
- `zh-TW` - Traditional Chinese
- `ja` - Japanese

## 📜 License

Distributed under the [MIT License](LICENSE). See `LICENSE` for more information.

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

---
Created with ❤️ by [iKnewX](https://github.com/iKnewX).
