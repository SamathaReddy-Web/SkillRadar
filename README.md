<div align="center">
  <img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
  <h1>🎯 SkillRadar</h1>
  <p><em>Your career clarity starts here. Built for college students, powered by AI.</em></p>
</div>

---

## 🚀 Overview

**SkillRadar** is an intelligent career counselor and technical coaching application designed to help students discover the role they were made for. By analyzing resumes and simulating realistic workplace scenarios, it identifies hidden strengths, pinpoints skill gaps, and generates actionable learning roadmaps.

## ✨ Features

- **📄 Resume Analysis & "Silent Student Detector"**: Upload your resume (PDF, DOCX, TXT) to get personalized job role recommendations. The AI detects hidden technical strengths and evaluates your analytical thinking and confidence levels.
- **🔍 Skill Gap & Placement Probability**: Once a target role is selected, the app identifies missing skills, performs a "Reality Check", and generates a placement probability heatmap (Service-based, Startups, Product-based companies).
- **🗺️ 30-Day Personalized Roadmap**: Automatically generates a 4-week structured learning roadmap with day-by-day tasks and specific resource links. Track your daily progress directly in the app!
- **🎙️ Scenario-Based Interview Simulation**: Test your skills against realistic, role-specific workplace scenarios. Answer via text or use your microphone for voice input!
- **🗣️ Communication Analysis**: When using voice input, receive detailed AI-driven feedback on English fluency, technical clarity, speaking pace, and filler word detection.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4, Motion (Animations), Lucide React (Icons)
- **AI Integration**: Google GenAI SDK (`@google/genai`) using the `gemini-2.5-flash` model.
- **Document Processing**: `mammoth` for local DOCX extraction.

## Running Locally

### Prerequisites
- Node.js (v18+ recommended)
- A Google Gemini API Key

### Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd skillradar
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory (you can copy `.env.example`) and add your Gemini API Key:
   ```env
   GEMINI_API_KEY="your_actual_api_key_here"
   ```

4. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`.


