# logX+: AI-Powered Log Analysis Platform

logX+ is a modern web application designed to simplify log analysis using the power of generative AI. Users can paste raw log text or upload `.log` files to receive a comprehensive, structured analysis, including a plain-English summary, a visual root cause chain, an error breakdown chart, and actionable recommendations.

The platform now features **Retrieval-Augmented Generation (RAG)**, using a history of past log analyses stored locally in your browser to provide richer, more context-aware insights on new incidents. It also includes a simulated on-chain verification mechanism to anchor a hash of the analysis report to the Solana devnet.



---

## ✨ Key Features

- **AI-Powered Analysis**: Leverages the Google Gemini API to intelligently parse and understand complex log data.
- **Retrieval-Augmented Generation (RAG)**: Uses a knowledge base of past log analyses (stored in `localStorage`) to provide context and improve the accuracy of new incident reports.
- **Structured JSON Output**: The AI is prompted to return a clean, predictable JSON object containing the full analysis.
- **Root Cause Visualization**: Generates a dynamic Mermaid.js flow chart to visually trace the sequence of events leading to an error.
- **Error Breakdown Chart**: Displays a clear Recharts pie chart categorizing different types of errors found in the logs.
- **Actionable Recommendations**: Provides a checklist of suggested fixes, highlighting critical priority items.
- **On-Chain Verification (Simulated)**: Creates a SHA-256 hash of the analysis report and simulates a transaction to the Solana devnet, returning a verifiable (fake) transaction ID.
- **Modern UI**: Clean, responsive, and intuitive user interface built with React and styled with Tailwind CSS.

---

## 🛠️ Tech Stack

- **Frontend**: React, TypeScript
- **Styling**: Tailwind CSS
- **AI**: Google Gemini API (`@google/genai`) with a RAG implementation.
- **Local Knowledge Base**: Browser `localStorage` to persist log analysis history.
- **Visualizations**:
  - **Diagrams**: Mermaid.js
  - **Charts**: Recharts
- **Blockchain (Simulated)**: Web Crypto API for hashing to simulate a Solana transaction.

---

## 🚀 Getting Started: Running Locally

This project is set up to run without a complex build process. You just need a code editor and a simple local web server.

### Step 1: Download the Project Files

Download all the project files and place them in a folder on your computer (e.g., `logx-project`).

### Step 2: Configure Your Gemini API Key

This is the most important step. You need to add your secret API key directly into the code.

1.  Open the file: `services/geminiService.ts`.
2.  Find this line near the top:
    ```typescript
    const API_KEY = process.env.API_KEY;
    ```
3.  **Replace** that line with your actual Gemini API key inside quotes:
    ```typescript
    const API_KEY = "YOUR_GEMINI_API_KEY_HERE";
    ```

> **⚠️ Security Warning:** This method is for local development only. Do not commit this file with your API key to a public repository like GitHub.

### Step 3: Run a Local Web Server

You cannot open `index.html` directly in the browser due to modern web security policies. You must serve the files from a local server. The easiest way is using Python's built-in server.

1.  Open your terminal or command prompt.
2.  Navigate into your project folder:
    ```bash
    cd path/to/your/logx-project
    ```
3.  Run the following command:
    ```bash
    python3 -m http.server
    ```
    If you don't have Python 3, you can try `python -m SimpleHTTPServer`.

### Step 4: Open the Application

Once the server is running, your terminal will display a local URL.

-   Open your web browser and go to: **`http://localhost:8000`**

Your `logX+` application is now live on your local machine!

---

## 📁 Project Structure

```
/
├── components/         # Reusable React components
│   ├── analysis/       # Components for displaying analysis results
│   └── ui/             # Generic UI components (Button, Card)
├── services/           # Logic for external APIs
│   ├── geminiService.ts  # Handles all communication with the Gemini AI
│   ├── solanaService.ts  # Simulates Solana hashing and verification
│   └── vectorDBService.ts # Manages the local RAG knowledge base
├── App.tsx             # Main application component and state management
├── index.html          # The main HTML entry point
├── index.tsx           # React application root
└── types.ts            # TypeScript type definitions
```
