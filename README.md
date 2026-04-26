# BeatLoom 🎶

> Music in perfect sync, across all your devices.

BeatLoom is a real-time collaborative music listening platform that allows users to create sync rooms, listen to tracks perfectly synchronized across multiple devices, and interact via built-in live chat.

## 📸 Screenshots

<details>
<summary>Click to view screenshots</summary>

### Landing Page
![Landing Page](./screenshots/landing.png)

### Dashboard / Home
![Dashboard](./screenshots/dashboard.png)

### Login
![Login Page](./screenshots/login.png)

### Sign Up
![Signup Page](./screenshots/signup.png)

</details>

## ✨ Features

- **Sync Rooms**: Create or join rooms to listen to music simultaneously with friends.
- **NTP-Synced Playback**: Ensures music is perfectly timed across all connected clients.
- **Live Chat**: Built-in real-time chat with participants in the same room.
- **YouTube Integration**: Search and play music directly from YouTube.
- **Playlist Management**: Create, edit, and manage your own music playlists.
- **Authentication**: Secure login with Email/Password, OTP, and Google OAuth.
- **Host Controls**: Granular room permissions (Play, Pause, Seek, Skip).

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js (React)
- **State Management**: Zustand
- **Real-time**: Socket.IO Client
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion

### Backend
- **Server**: Node.js & Express.js
- **Real-time**: Socket.IO
- **Database**: MongoDB & Mongoose
- **Media Hosting**: Cloudinary
- **YouTube Tools**: `@distube/ytdl-core`, `play-dl`, `yt-search`

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB instance
- Cloudinary account
- Google OAuth credentials

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/BeatLoom.git
   cd BeatLoom/beatloom
   ```

2. **Setup Server**
   ```bash
   cd server
   npm install
   # Create a .env file and configure your environment variables
   npm run dev
   ```

3. **Setup Client**
   ```bash
   cd ../client
   npm install
   # Create a .env.local file and configure your environment variables
   npm run dev
   ```

## 📁 Core Concepts

Based on the project's internal structure:
- **`roomId`**: Unique identifier for a sync room.
- **`sessionId`**: Mapped to the current room ID for reconnects.
- **`playbackState`**: Real-time synced state including `audioSource`, `trackPositionSeconds`, and `serverTimeToExecute` (using NTP-synced timestamps for simultaneous playback).

## 📜 License

This project is licensed under the ISC License.
