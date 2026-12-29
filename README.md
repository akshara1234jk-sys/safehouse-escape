# Safehouse Escape

Initial web game project structure using HTML, CSS, and modular JavaScript.

## Project Structure

```
safehouse escape/
├── index.html          # Entry HTML page
├── css/
│   └── style.css       # Styles and layout
├── js/
│   └── main.js         # App bootstrap / entry script
├── game/
│   ├── engine.js       # Core game loop and rendering
│   ├── state.js        # Game state management
│   └── levels.js       # Room and level definitions
├── assets/
│   ├── images/         # Sprites, backgrounds, UI icons
│   ├── audio/          # Sound effects and music
│   └── fonts/          # Custom fonts
└── .gitignore
```

## Running Locally

Because `js/main.js` uses ES modules, serve the folder with a local static server (for example, `npx serve` or Python's `python -m http.server 8000`) and open it in a browser.
