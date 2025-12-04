# IdeaSynth

IdeaSynth is an intelligent application designed to transform user browsing history into structured, viable startup concepts. By leveraging local machine learning models for semantic clustering and cloud-based Large Language Models (LLMs) for ideation, it provides a sophisticated pipeline for identifying latent user interests and synthesizing them into actionable business opportunities.

## Architecture Overview

The system operates on a decoupled client-server architecture, ensuring separation of concerns between data ingestion, processing, and presentation.

### Backend (FastAPI & Python)

The backend serves as the core processing engine, handling data ingestion, vectorization, clustering, and LLM orchestration.

- **API Layer**: Built with FastAPI, providing high-performance, asynchronous endpoints for history upload, status polling, and data retrieval.
- **ML Engine**:
  - **Vectorization**: Utilizes the `all-MiniLM-L6-v2` SentenceTransformer model to generate 384-dimensional dense vector embeddings for each history entry. This allows for semantic understanding of browsing data beyond simple keyword matching.
  - **Clustering**: Implements K-Means clustering to group semantically similar browsing sessions into distinct interest clusters. The optimal number of clusters is dynamically determined based on dataset size.
  - **Keyword Extraction**: Uses TF-IDF (Term Frequency-Inverse Document Frequency) vectorization to extract representative keywords for each cluster, providing immediate context to the user.
- **Generative AI Integration**: Interfaces with Google's Gemini 2.5 Flash model to synthesize the context of each cluster into structured startup ideas, complete with names, target audiences, and value propositions.
- **Database**: SQLite is used for persistent storage of history entries, embeddings (stored as binary blobs), and generated ideas, ensuring data continuity across sessions.

### Frontend (Next.js & React)

The frontend delivers a modern, responsive user interface designed for data visualization and interaction.

- **Framework**: Next.js 14 (App Router) with React, providing server-side rendering and static site generation capabilities.
- **Styling**: Tailwind CSS v4 is utilized for a utility-first styling approach, implementing a custom "Midnight Synthesis" design system with advanced glassmorphism effects and complex animations.
- **Visualization**:
  - **Force-Directed Graph**: Renders an interactive network of history clusters, allowing users to visualize the relationships and density of their browsing habits.
  - **Bento Grid**: Displays clusters in a structured, responsive grid layout with rich metadata and interactive elements.
- **State Management**: React Hooks and Context API manage application state, including processing status, active clusters, and user preferences.

### Chrome Extension

A dedicated browser extension facilitates secure and seamless data extraction.

- **Manifest V3**: Compliant with the latest Chrome extension standards for security and performance.
- **History API**: securely queries the user's browsing history (last 90 days, up to 10,000 items) locally within the browser.
- **Data Transport**: Formats and transmits history data to the local backend server via secure POST requests.

## Technical Stack

- **Language**: Python 3.10+ (Backend), TypeScript (Frontend)
- **Web Frameworks**: FastAPI, Next.js
- **Machine Learning**: PyTorch, SentenceTransformers, Scikit-learn
- **LLM Provider**: Google Gemini API
- **Database**: SQLite
- **Styling**: Tailwind CSS
- **Browser API**: Chrome Extensions API (Manifest V3)

## Installation and Setup

### Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- Google Gemini API Key

### Backend Setup

1. Navigate to the backend directory:
   cd backend

2. Create a virtual environment:
   python -m venv venv

3. Activate the virtual environment:
   - Windows: venv\Scripts\activate
   - Unix/MacOS: source venv/bin/activate

4. Install dependencies:
   pip install -r requirements.txt

5. Configure environment variables:
   Create a .env file in the backend directory and add your API key:
   GEMINI_API_KEY=your_api_key_here

6. Start the server:
   uvicorn main:app --reload

### Frontend Setup

1. Navigate to the frontend directory:
   cd frontend

2. Install dependencies:
   npm install

3. Start the development server:
   npm run dev

### Extension Setup

1. Open Google Chrome and navigate to chrome://extensions.
2. Enable "Developer mode" in the top right corner.
3. Click "Load unpacked".
4. Select the extension directory within the project folder.

## Usage

1. Ensure both backend and frontend servers are running.
2. Click the IdeaSynth extension icon in your browser toolbar.
3. Click "Analyze History & Generate".
4. The extension will extract your history and redirect you to the dashboard.
5. Explore the generated clusters and view the synthesized startup ideas.
