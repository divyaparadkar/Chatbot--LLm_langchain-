# 🛡️ AegisCRM — AI-First HCP Log Interaction System

AegisCRM is a state-of-the-art, AI-powered CRM dashboard designed for healthcare sales representatives. It introduces an intelligent, split-pane workflow that integrates **ambient AI voice-to-text recording**, **LangGraph-driven agentic workflows**, and a **real-time interactive form**.

Represenatives can either log doctor interactions manually or simply talk/chat to an ambient AI assistant to automatically extract details, check clinical compliance, recommend materials, and submit interaction reports.

---

## 🚀 Key Features

*   **🎙️ Web Speech API Microphone Integration:** Speak directly into the app to transcribe interactions in real-time. It features a modern audio visualizer and seamless simulation fallback for unsupported environments.
*   **⛓️ Client-Side LangGraph Workflow Engine:** An execution engine built in vanilla JS (`StateGraph`) that chains an `Agent Node` with an `Action Node` to validate data, run multi-turn extraction, call functions/tools, and handle user feedback.
*   **🤖 Multi-LLM Support:** 
    *   *Simulated Mode (Default):* High-fidelity rule-based extraction that runs instantly offline.
    *   *Gemini Model:* Integrates Native Tool Calling using Google Gemini APIs (e.g. `gemini-2.5-flash`).
    *   *OpenAI Model:* Supports OpenAI `gpt-4o` tool-calling endpoints.
*   **✨ Field Micro-Animations:** Real-time form fields highlight with subtle glowing animations when modified or auto-filled by the AI agent.
*   **📊 Rich Materials & Samples Management:** Interactive catalogs for prescribing brochures, trial sheets, and titration starter packs.
*   **📜 Dynamic Timeline Feed:** Filter and search through past interaction histories, view transcripts, attachments, and next steps.

---

## 🛠️ Tech Stack

*   **Frontend Library:** React 18+ (using Vite)
*   **Styling:** Vanilla CSS (Glassmorphic surfaces, responsive flex grids, custom animations)
*   **Icons:** Lucide React
*   **AI Orchestration:** Custom JavaScript implementation of LangGraph (`StateGraph`)

---

## 🧬 LangGraph Workflow Architecture

Below is the execution flow of the AegisCRM LangGraph agent when a user provides text or voice input:

```mermaid
graph TD
    START([START]) --> AgentNode["Agent Node: Query LLM / Simulator"]
    AgentNode --> Decision{"Has Staged Tool Calls?"}
    
    Decision -- "Yes" --> ActionNode["Action Node: Mutate Form State & Trigger Highlights"]
    ActionNode --> Decision
    
    Decision -- "No" --> END(["END: Render AI Response & Submit Form"])
```

### Supported Tools / Function Declarations
1.  `log_interaction`: Extracts HCP name, interaction type, date/time, topics discussed, sentiment, materials, and samples.
2.  `edit_interaction`: Modifies specific fields of the interaction log based on corrections.
3.  `suggest_follow_ups`: Generates a checklist of follow-up tasks.
4.  `recommend_materials_samples`: Recommends materials/samples based on clinical discussion topics.
5.  `submit_interaction`: Validates and submits the completed form, saving to history.

---

## 📦 Getting Started

### Prerequisites
Make sure you have Node.js installed on your system.

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/divyaparadkar/Chatbot--LLm_langchain-.git
   cd Chatbot--LLm_langchain-
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server locally:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

---

## ⚙️ Configuration & API Integration
To connect AegisCRM to live LLM APIs:
1. Click the **Settings Gear Icon** in the top-right header.
2. Choose **Gemini API** or **OpenAI API**.
3. Input your API key and select a model name.
4. Close settings. The LangGraph agent will now query your chosen model using native function calling!
