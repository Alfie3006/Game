# replit.md

## Overview

This is a match-3 puzzle game (similar to Candy Crush or Bejeweled) built as a full-stack web application. Players swap adjacent gems on a dynamic grid (7×7 to 10×10) to create matches of 3 or more, collecting gems to complete levels. The game features collection-based level progression, special abilities, daily challenges, achievements, and a leaderboard system.

## User Preferences

Preferred communication style: Simple, everyday language.

## Game Features

### Core Gameplay
- **Collection-Based Progression**: Complete levels by collecting required amounts of each gem type
- **Dynamic Board Sizing**: Board grows from 7×7 to 10×10 as levels increase
- **Board Shapes**: Different shapes at higher levels (diamond, cross, heart, corners patterns)
  - Levels 1-4, 6: Standard square grid
  - Level 5: Diamond shape (9×9)
  - Level 7: Cross shape (9×9)
  - Level 8: Diamond shape (10×10)
  - Level 9: Heart shape (10×10)
  - Level 10: Corners shape (10×10 with corners cut out)
- **Progressive Difficulty**: 4 gem types at early levels, up to 6 at higher levels
- **Move Counter**: Limited moves per level (18 base + level × 1.5)
- **Special Abilities**: Match 4+ gems or 2×2 squares for special effects (row/column clear, radial blast, color clear)

### Obstacle System (Levels 11-20)
- **Rocks**: Immovable blockers that cannot be matched or swapped
- **Ice Layers**: Gems frozen in 1-3 layers of ice; match adjacent gems to break layers
- **Chains**: Lock gems in place; break by matching adjacent gems
- **Crates**: Fall to bottom; must be cleared when they reach the bottom row
- **Honey**: Sticky obstacles that slow gem movement; cleared by adjacent matches
- **Slime**: Spreads to adjacent cells between turns; cleared by adjacent matches
- **Portals**: Teleport gems between linked portal pairs
- **Conveyors**: Move gems in the indicated direction between turns
- Each obstacle type is introduced in a specific level with a tutorial popup
- Level selector shows "New!" indicator when new obstacle types appear

### Quality of Life Features
- **Hint System**: After 5 seconds of inactivity, highlights a valid move
- **Auto-Shuffle**: Detects when no moves available and reshuffles the board
- **Star Rating**: Earn 1-3 stars based on moves efficiency
- **Combo System**: Chain reactions award score multipliers

### Audio & Settings
- **Sound Effects**: Audio feedback for matches, combos, special abilities, level completion
- **Dark Mode**: Toggle between light and dark themes
- **Settings Menu**: Access stats, achievements, and toggle settings

### Player Progression
- **Achievements**: 12 badges for various milestones (first level, combos, gem collection, etc.)
- **Player Stats**: Track total gems collected, highest combo, etc.
- **Daily Challenge**: Unique seeded level each day with 2x score bonus
- **Level Selector**: Pick any unlocked level to replay
- **Per-Level High Scores**: Track and display best score for each level

### Coin & Power-Up System
- **Coins**: Earned through level completion and scoring (scarce economy)
- **Power-Ups**: 4 types stored in inventory
  - Row Blast (50 coins): Clear entire row of clicked gem
  - Column Blast (50 coins): Clear entire column of clicked gem
  - Color Bomb (100 coins): Clear all gems of one color
  - Extra Moves (30 coins): Add 5 moves immediately
- **First-Time Bonus**: New players receive 1 of each power-up free
- **Visual Feedback**: Crosshair cursor and yellow highlight when power-up active

### Onboarding
- **Tutorial**: First-time player guide explaining game mechanics

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state, React useState for local game state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style variant)
- **Animations**: Framer Motion for gem animations and transitions
- **Visual Effects**: canvas-confetti for level-up celebrations
- **Audio**: Web Audio API for synthesized sound effects
- **Build Tool**: Vite with path aliases (@/ for client/src, @shared/ for shared)

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints defined in shared/routes.ts with Zod validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Development**: tsx for TypeScript execution, Vite dev server with HMR

### Data Storage
- **Database**: PostgreSQL for leaderboard scores
- **LocalStorage**: Player stats, achievements, settings, level progress, tutorial state

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components
      game-board.tsx          # Main game grid with gem interactions (forwardRef for power-up triggers)
      powerup-bar.tsx         # Power-up buttons with coin counter and inventory
      game-hud.tsx            # Score, moves, collection progress display
      level-complete-dialog.tsx  # Level completion with star rating
      level-selector.tsx      # Level selection screen
      settings-menu.tsx       # Settings, stats, achievements tabs
      tutorial-overlay.tsx    # First-time player tutorial
      achievement-toast.tsx   # Achievement unlock notification
      daily-challenge-button.tsx # Daily challenge launcher
      leaderboard.tsx         # High score display
      score-dialog.tsx        # End game score submission
    hooks/        # Custom hooks (use-scores, use-toast)
    lib/          # Game logic, utilities
      game-logic.ts           # Core game mechanics
      audio.ts                # Sound effect system
      settings-context.tsx    # Settings state provider
      player-stats.ts         # Stats tracking
      achievements.ts         # Achievement definitions and tracking
      daily-challenge.ts      # Daily challenge generation
      powerups.ts             # Coin and power-up inventory system
    pages/        # Page components (game, not-found)
server/           # Express backend
  index.ts        # Server entry point
  routes.ts       # API route handlers
  storage.ts      # Database access layer
  db.ts           # Database connection
shared/           # Shared between client and server
  schema.ts       # Drizzle schema definitions
  routes.ts       # API route contracts with Zod schemas
```

### Key Design Decisions

1. **Collection-Based Level Completion**: Players must collect specific gem counts rather than reaching a score threshold, making gameplay more strategic.

2. **Client-Side State**: Most game state (stats, achievements, settings) stored in localStorage for instant access and offline support.

3. **Synthesized Audio**: Uses Web Audio API to generate sounds procedurally, avoiding external audio file dependencies.

4. **Seeded Daily Challenges**: Daily challenges use date-based seeds for deterministic level generation that's the same for all players.

5. **Hint System with Timer**: Automatically shows valid moves after inactivity to prevent player frustration.

## External Dependencies

### Database
- **PostgreSQL**: Primary data store for leaderboard, connection via DATABASE_URL environment variable
- **Drizzle ORM**: Type-safe database queries and schema management

### Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **framer-motion**: Animation library for smooth gem movements
- **canvas-confetti**: Visual celebration effects
- **lucide-react**: Icon library for gem types (Sun, Moon, Star, Cloud, Heart, Zap)

### UI Framework
- **shadcn/ui**: Pre-built accessible components built on Radix UI
- **Tailwind CSS**: Utility-first CSS framework
- **class-variance-authority**: Component variant management

### Development Tools
- **Vite**: Frontend build tool with HMR
- **esbuild**: Production bundling for server
- **drizzle-kit**: Database migration management
