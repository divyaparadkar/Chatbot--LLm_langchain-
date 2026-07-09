// LangGraph Client-Side Engine for CRM HCP Log Interaction
// Supports both a local Simulated LLM (rule-based extraction) and real API keys (Gemini / OpenAI)
import { hcpsList as HCPS_LIST } from './mockData';

export class StateGraph {
  constructor() {
    this.nodes = {};
    this.edges = [];
    this.conditionalEdges = [];
  }

  addNode(name, fn) {
    this.nodes[name] = fn;
    return this;
  }

  addEdge(fromNode, toNode) {
    this.edges.push({ from: fromNode, to: toNode });
    return this;
  }

  addConditionalEdges(fromNode, checkFn) {
    this.conditionalEdges.push({ from: fromNode, check: checkFn });
    return this;
  }

  async run(initialState, onStepCallback) {
    let state = { ...initialState };
    let currentNode = "START";
    
    state.logs = state.logs || [];
    state.logs.push(`[${new Date().toLocaleTimeString()}] [START] Initiating LangGraph agent workflow...`);
    state.activeNode = "START";
    if (onStepCallback) onStepCallback(state);

    let stepsCount = 0;
    const maxSteps = 10;

    // Transition from START to the first node
    const firstEdge = this.edges.find(e => e.from === "START");
    if (firstEdge) {
      currentNode = firstEdge.to;
    } else {
      state.logs.push(`[SYSTEM] No starting edge found!`);
      state.activeNode = "END";
      if (onStepCallback) onStepCallback(state);
      return state;
    }

    while (currentNode !== "END" && stepsCount < maxSteps) {
      stepsCount++;
      state.activeNode = currentNode;
      state.logs.push(`[${new Date().toLocaleTimeString()}] [Node: ${currentNode}] Entering node...`);
      if (onStepCallback) onStepCallback(state);

      // Execute node function
      const nodeFn = this.nodes[currentNode];
      if (nodeFn) {
        state = await nodeFn(state);
      }

      // Check conditional edges
      const cond = this.conditionalEdges.find(e => e.from === currentNode);
      if (cond) {
        const nextNode = cond.check(state);
        state.logs.push(`[${new Date().toLocaleTimeString()}] [Transition] Routing from ${currentNode} to ${nextNode} via conditional edge.`);
        currentNode = nextNode;
      } else {
        // Check normal edge
        const edge = this.edges.find(e => e.from === currentNode);
        if (edge) {
          currentNode = edge.to;
        } else {
          currentNode = "END";
        }
      }
      
      // Delay slightly for visual effect
      await new Promise(r => setTimeout(r, 600));
    }

    state.activeNode = "END";
    state.logs.push(`[${new Date().toLocaleTimeString()}] [END] LangGraph execution finished.`);
    if (onStepCallback) onStepCallback(state);
    return state;
  }
}

// Using registry imported from mockData at top of file

// Tools list schema definition for LLM APIs
export const TOOLS_SCHEMA = [
  {
    name: "log_interaction",
    description: "Logs the primary details of the HCP interaction into the CRM form fields.",
    parameters: {
      type: "object",
      properties: {
        hcp_name: { type: "string", description: "HCP Name, e.g. Dr. John Smith, MD. Must match or be close to one in the database." },
        interaction_type: { type: "string", enum: ["Meeting", "Call", "Email", "Webinar"], description: "Type of interaction." },
        date: { type: "string", description: "Date of interaction (YYYY-MM-DD)." },
        time: { type: "string", description: "Time of interaction (HH:MM)." },
        attendees: { type: "array", items: { type: "string" }, description: "List of attendees (e.g. rep name, doctor)." },
        topics: { type: "string", description: "Key clinical discussion points." },
        sentiment: { type: "string", enum: ["Positive", "Neutral", "Negative"], description: "Observed HCP sentiment." },
        materials: { type: "array", items: { type: "string" }, description: "Materials shared." },
        samples: { type: "array", items: { type: "string" }, description: "Samples distributed." },
        outcomes: { type: "string", description: "Key outcomes, next steps or agreements." }
      },
      required: ["hcp_name"]
    }
  },
  {
    name: "edit_interaction",
    description: "Modifies specific fields of the interaction log based on corrections, leaving other fields unchanged.",
    parameters: {
      type: "object",
      properties: {
        hcp_name: { type: "string" },
        interaction_type: { type: "string", enum: ["Meeting", "Call", "Email", "Webinar"] },
        date: { type: "string" },
        time: { type: "string" },
        attendees: { type: "array", items: { type: "string" } },
        topics: { type: "string" },
        sentiment: { type: "string", enum: ["Positive", "Neutral", "Negative"] },
        materials: { type: "array", items: { type: "string" } },
        samples: { type: "array", items: { type: "string" } },
        outcomes: { type: "string" }
      }
    }
  },
  {
    name: "suggest_follow_ups",
    description: "Generates or updates the checklist of follow-up actions based on the conversation text or topics.",
    parameters: {
      type: "object",
      properties: {
        actions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string", description: "Text description of the action item." },
              completed: { type: "boolean" }
            },
            required: ["text"]
          }
        }
      },
      required: ["actions"]
    }
  },
  {
    name: "recommend_materials_samples",
    description: "Recommends additional relevant materials or samples based on clinical topics discussed.",
    parameters: {
      type: "object",
      properties: {
        recommended_materials: { type: "array", items: { type: "string" } },
        recommended_samples: { type: "array", items: { type: "string" } }
      },
      required: ["recommended_materials", "recommended_samples"]
    }
  },
  {
    name: "submit_interaction",
    description: "Validates and submits the completed CRM interaction log, resetting the form and saving to history.",
    parameters: {
      type: "object",
      properties: {
        confirm: { type: "boolean", description: "Set to true to submit." }
      },
      required: ["confirm"]
    }
  }
];

function runSimulatedLLM(userPrompt, formState, executedTools) {
  const prompt = userPrompt.toLowerCase();
  const toolCalls = [];

  // Rule 1: Submit check
  if (prompt.includes("submit") || prompt.includes("save interaction") || prompt.includes("save log")) {
    if (!executedTools.includes("submit_interaction")) {
      toolCalls.push({
        toolName: "submit_interaction",
        arguments: { confirm: true }
      });
      return toolCalls;
    }
  }

  // Rule 2: Edit/Update check
  const isCorrection = prompt.includes("change") || prompt.includes("edit") || prompt.includes("update") || prompt.includes("instead") || prompt.includes("correct") || prompt.includes("sorry");
  if (isCorrection && !executedTools.includes("edit_interaction")) {
    const edits = {};
    if (prompt.includes("vance")) edits.hcp_name = "Dr. Michael Vance, MD";
    if (prompt.includes("smith")) edits.hcp_name = "Dr. John Smith, MD";
    if (prompt.includes("chen")) edits.hcp_name = "Dr. Robert Chen, MD";
    if (prompt.includes("doe")) edits.hcp_name = "Dr. Jane Doe, MD";
    if (prompt.includes("jenkins")) edits.hcp_name = "Dr. Sarah Jenkins, MD";

    if (prompt.includes("positive")) edits.sentiment = "Positive";
    if (prompt.includes("neutral")) edits.sentiment = "Neutral";
    if (prompt.includes("negative")) edits.sentiment = "Negative";

    if (prompt.includes("meeting")) edits.interaction_type = "Meeting";
    if (prompt.includes("call")) edits.interaction_type = "Call";
    if (prompt.includes("email")) edits.interaction_type = "Email";

    // Extract dates like YYYY-MM-DD
    const dateMatch = userPrompt.match(/\d{4}-\d{2}-\d{2}/);
    if (dateMatch) edits.date = dateMatch[0];

    toolCalls.push({
      toolName: "edit_interaction",
      arguments: edits
    });
  }

  // Rule 3: Main Logging tool (log_interaction)
  if (!executedTools.includes("log_interaction") && !isCorrection) {
    const logArgs = {
      hcp_name: "Dr. John Smith, MD", // default fallback
      interaction_type: "Meeting",
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0].substring(0, 5),
      attendees: ["Alex Carter (Rep)"],
      topics: "",
      sentiment: "Positive",
      materials: [],
      samples: []
    };

    // Match HCP
    if (prompt.includes("vance")) logArgs.hcp_name = "Dr. Michael Vance, MD";
    else if (prompt.includes("chen")) logArgs.hcp_name = "Dr. Robert Chen, MD";
    else if (prompt.includes("doe")) logArgs.hcp_name = "Dr. Jane Doe, MD";
    else if (prompt.includes("jenkins")) logArgs.hcp_name = "Dr. Sarah Jenkins, MD";
    else if (prompt.includes("smith")) logArgs.hcp_name = "Dr. John Smith, MD";

    // Match Sentiment
    if (prompt.includes("neutral")) logArgs.sentiment = "Neutral";
    else if (prompt.includes("negative")) logArgs.sentiment = "Negative";

    // Match Interaction Type
    if (prompt.includes("call")) logArgs.interaction_type = "Call";
    else if (prompt.includes("email")) logArgs.interaction_type = "Email";
    else if (prompt.includes("webinar")) logArgs.interaction_type = "Webinar";

    // Extract Topics
    if (prompt.includes("product x") || prompt.includes("efficacy") || prompt.includes("safety") || prompt.includes("renal") || prompt.includes("cardiashield")) {
      logArgs.topics = userPrompt;
    } else {
      logArgs.topics = "Discussed clinical metrics and efficacy data.";
    }

    // Extract Materials
    if (prompt.includes("brochure")) logArgs.materials.push("Brochures");
    if (prompt.includes("trial") || prompt.includes("outcome")) logArgs.materials.push("Clinical Trial Outcome Sheets");
    if (prompt.includes("safety")) logArgs.materials.push("Safety Registry Data PDF");

    // Extract Samples
    if (prompt.includes("titration")) logArgs.samples.push("CardiaShield 5mg Titration Pack");
    if (prompt.includes("starter") || prompt.includes("pack")) logArgs.samples.push("CardiaShield 10mg Starter Pack");

    toolCalls.push({
      toolName: "log_interaction",
      arguments: logArgs
    });
  }

  // Rule 4: Suggest Follow-ups
  if (!executedTools.includes("suggest_follow_ups") && (prompt.includes("follow-up") || prompt.includes("schedule") || prompt.includes("sync") || prompt.includes("next week") || prompt.includes("email") || prompt.includes("send"))) {
    const actions = [];
    if (prompt.includes("schedule") || prompt.includes("sync") || prompt.includes("meet")) {
      actions.push({ text: "Schedule follow-up cardiology sync next week", completed: false });
    }
    if (prompt.includes("email") || prompt.includes("send") || prompt.includes("brochure") || prompt.includes("pdf")) {
      actions.push({ text: "Email efficacy brochure and safety PDF registry", completed: false });
    }
    if (actions.length === 0) {
      actions.push({ text: "Schedule follow-up discussion", completed: false });
    }
    toolCalls.push({
      toolName: "suggest_follow_ups",
      arguments: { actions }
    });
  }

  // Rule 5: Recommend Materials & Samples
  if (!executedTools.includes("recommend_materials_samples") && (prompt.includes("recommend") || prompt.includes("suggest") || prompt.includes("material") || prompt.includes("sample") || prompt.includes("safety") || prompt.includes("renal"))) {
    const recommended_materials = [];
    const recommended_samples = [];
    
    if (prompt.includes("safety")) {
      recommended_materials.push("Safety Registry Data PDF");
    } else {
      recommended_materials.push("Clinical Trial Outcome Sheets");
    }

    if (prompt.includes("titration")) {
      recommended_samples.push("CardiaShield 5mg Titration Pack");
    } else {
      recommended_samples.push("CardiaShield 10mg Starter Pack");
    }

    toolCalls.push({
      toolName: "recommend_materials_samples",
      arguments: { recommended_materials, recommended_samples }
    });
  }

  return toolCalls;
}

// Call Real Gemini API with Native Tool Calling
async function runGeminiLLM(userPrompt, formState, executedTools, apiKey, modelName) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
  
  // Format history messages and system prompt
  const systemInstruction = `You are an AI-First CRM assistant that manages a healthcare sales rep log interaction form.
You drive a split-pane layout where the left form is read-only and must be filled exclusively using your tools.
Analyze the user's message and invoke the appropriate tool to update the form.
Supported tools:
- log_interaction: extracts all fields to log.
- edit_interaction: edits specific fields.
- suggest_follow_ups: suggests follow-up actions checklist.
- recommend_materials_samples: recommends materials or samples.
- submit_interaction: submits the interaction log.

Current form state: ${JSON.stringify(formState)}
Executed tools in this run: ${JSON.stringify(executedTools)}

Call ONE tool at a time that is appropriate and hasn't been executed in this run yet. If no further tools are needed, return text response to the user.`;

  const payload = {
    contents: [
      { role: "user", parts: [{ text: userPrompt }] }
    ],
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    tools: [
      {
        functionDeclarations: TOOLS_SCHEMA
      }
    ],
    toolConfig: {
      functionCallingConfig: {
        mode: "AUTO"
      }
    }
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const calls = parts
      .filter(p => p.functionCall)
      .map(p => ({
        toolName: p.functionCall.name,
        arguments: p.functionCall.args
      }));
    
    return calls;
  } catch (err) {
    console.error("Gemini API Error:", err);
    throw new Error("Gemini API invocation failed: " + err.message);
  }
}

// Call Real OpenAI API with Tool Calling
async function runOpenAILLM(userPrompt, formState, executedTools, apiKey, modelName) {
  const url = "https://api.openai.com/v1/chat/completions";
  
  const messages = [
    {
      role: "system",
      content: `You are an AI-First CRM assistant that manages a healthcare sales rep log interaction form.
You drive a split-pane layout where the left form is read-only and must be filled exclusively using your tools.
Current form state: ${JSON.stringify(formState)}
Executed tools in this run: ${JSON.stringify(executedTools)}

Call appropriate tools that haven't been executed in this run yet. If no further tools are needed, respond with normal text.`
    },
    {
      role: "user",
      content: userPrompt
    }
  ];

  const payload = {
    model: modelName,
    messages: messages,
    tools: TOOLS_SCHEMA.map(tool => ({
      type: "function",
      function: tool
    })),
    tool_choice: "auto"
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    
    if (data.error) {
      throw new Error(data.error.message);
    }
    
    const message = data.choices?.[0]?.message;
    const toolCalls = message?.tool_calls || [];
    const calls = toolCalls
      .filter(tc => tc.type === 'function' && tc.function)
      .map(tc => ({
        toolName: tc.function.name,
        arguments: JSON.parse(tc.function.arguments || '{}')
      }));
    
    return calls;
  } catch (err) {
    console.error("OpenAI API Error:", err);
    throw new Error("OpenAI API invocation failed: " + err.message);
  }
}

// Main Graph compiler and runner
export async function compileAndRunAgent(prompt, currentFormState, apiSettings, onStepCallback) {
  const executedTools = [];
  let formState = { ...currentFormState };
  let finalMessage = "";
  let isSubmitTriggered = false;

  const graph = new StateGraph();

  // 1. Agent Node
  graph.addNode("agent", async (state) => {
    state.logs.push(`[SYSTEM] Querying LLM (${apiSettings.mode === 'simulated' ? 'Simulated' : apiSettings.mode}) for tools...`);
    
    let decision = null;
    
    try {
      if (apiSettings.mode === "simulated") {
        decision = runSimulatedLLM(prompt, formState, executedTools);
      } else if (apiSettings.mode === "gemini") {
        decision = await runGeminiLLM(prompt, formState, executedTools, apiSettings.apiKey, apiSettings.geminiModel);
      } else if (apiSettings.mode === "openai") {
        decision = await runOpenAILLM(prompt, formState, executedTools, apiSettings.apiKey, apiSettings.openaiModel);
      }
    } catch (e) {
      state.logs.push(`[ERROR] LLM Error: ${e.message}. Falling back to Simulated LLM...`);
      decision = runSimulatedLLM(prompt, formState, executedTools);
    }

    // Normalize decision to a queue (array)
    let toolCalls = [];
    if (Array.isArray(decision)) {
      toolCalls = [...decision];
    } else if (decision && typeof decision === "object" && decision.toolName) {
      toolCalls = [decision];
    }

    if (toolCalls.length > 0) {
      state.toolCalls = toolCalls;
      state.logs.push(`[SYSTEM] Queued ${toolCalls.length} tool(s) for execution: ${toolCalls.map(t => t.toolName).join(", ")}`);
    } else {
      state.logs.push(`[LLM Decision] Graph execution complete. Generating final response...`);
      state.toolCalls = [];
      
      // Determine final message based on execution
      if (executedTools.length > 0) {
        if (executedTools.includes("submit_interaction")) {
          finalMessage = "CRM interaction log submitted successfully! Moving to timeline.";
          isSubmitTriggered = true;
        } else if (executedTools.includes("log_interaction")) {
          finalMessage = "**Interaction logged successfully!** The details (HCP Name, Date, Sentiment, and Materials) have been automatically populated based on your summary. Would you like me to suggest a specific follow-up action, such as scheduling a meeting?";
        } else {
          finalMessage = `Form has been updated via ${executedTools.join(", ")}. Let me know if you need to edit fields, recommend items, or submit!`;
        }
      } else {
        finalMessage = "I'm not sure how to process that. Try saying: 'Met Dr. Smith, positive sentiment, shared brochure' or 'Submit interaction'.";
      }
    }

    return state;
  });

  // 2. Action (Tools) Node
  graph.addNode("action", async (state) => {
    if (!state.toolCalls || state.toolCalls.length === 0) return state;

    // Shift the first tool call from the queue
    const tool = state.toolCalls.shift();
    const name = tool.toolName;
    const args = tool.arguments;

    state.logs.push(`[Executing Tool] '${name}' with args: ${JSON.stringify(args)}`);
    executedTools.push(name);

    // Apply tool mutation to formState
    if (name === "log_interaction") {
      // Find matching HCP
      const matchedHcp = HCPS_LIST.find(h => 
        h.name.toLowerCase().includes((args.hcp_name || '').toLowerCase()) || 
        (args.hcp_name || '').toLowerCase().includes(h.name.toLowerCase())
      ) || HCPS_LIST[4]; // default to Dr. John Smith, MD

      formState.selectedHcp = matchedHcp;
      formState.hcpSearch = matchedHcp.name;
      if (args.interaction_type) formState.interactionType = args.interaction_type;
      if (args.date) formState.interactionDate = args.date;
      if (args.time) formState.interactionTime = args.time;
      if (args.topics) formState.topicsDiscussed = args.topics;
      if (args.sentiment) formState.sentiment = args.sentiment;
      if (args.outcomes) formState.outcomes = args.outcomes;
      if (args.materials) formState.materialsShared = args.materials;
      if (args.samples) formState.samplesDistributed = args.samples;
      if (args.attendees) formState.attendeesList = args.attendees;

      // Trigger AI highlights on updated fields
      state.aiUpdatedFields = {
        ...state.aiUpdatedFields,
        hcp: true,
        sentiment: true,
        materials: args.materials && args.materials.length > 0,
        samples: args.samples && args.samples.length > 0,
        topics: !!args.topics,
        outcomes: !!args.outcomes
      };
    } 
    else if (name === "edit_interaction") {
      const updates = {};
      if (args.hcp_name) {
        const matched = HCPS_LIST.find(h => h.name.toLowerCase().includes(args.hcp_name.toLowerCase())) || { name: args.hcp_name };
        formState.selectedHcp = matched;
        formState.hcpSearch = matched.name;
        updates.hcp = true;
      }
      if (args.interaction_type) formState.interactionType = args.interaction_type;
      if (args.date) formState.interactionDate = args.date;
      if (args.time) formState.interactionTime = args.time;
      if (args.topics) {
        formState.topicsDiscussed = args.topics;
        updates.topics = true;
      }
      if (args.sentiment) {
        formState.sentiment = args.sentiment;
        updates.sentiment = true;
      }
      if (args.outcomes) {
        formState.outcomes = args.outcomes;
        updates.outcomes = true;
      }
      if (args.materials) {
        formState.materialsShared = args.materials;
        updates.materials = true;
      }
      if (args.samples) {
        formState.samplesDistributed = args.samples;
        updates.samples = true;
      }
      if (args.attendees) formState.attendeesList = args.attendees;

      state.aiUpdatedFields = { ...state.aiUpdatedFields, ...updates };
    } 
    else if (name === "suggest_follow_ups") {
      if (args.actions) {
        formState.followUpActions = args.actions;
      }
    } 
    else if (name === "recommend_materials_samples") {
      if (args.recommended_materials) {
        formState.materialsShared = Array.from(new Set([...formState.materialsShared, ...args.recommended_materials]));
      }
      if (args.recommended_samples) {
        formState.samplesDistributed = Array.from(new Set([...formState.samplesDistributed, ...args.recommended_samples]));
      }
      state.aiUpdatedFields = {
        ...state.aiUpdatedFields,
        materials: args.recommended_materials && args.recommended_materials.length > 0,
        samples: args.recommended_samples && args.recommended_samples.length > 0
      };
    }
    else if (name === "submit_interaction") {
      // Handles submit validation and tab switching later
      isSubmitTriggered = true;
    }

    state.formState = { ...formState };
    return state;
  });

  // Graph wiring: START -> agent -> tools (if toolCalls exist) -> agent -> END
  graph.addEdge("START", "agent");
  graph.addConditionalEdges("agent", (state) => {
    return state.toolCalls.length > 0 ? "action" : "END";
  });
  graph.addConditionalEdges("action", (state) => {
    return state.toolCalls.length > 0 ? "action" : "agent";
  });

  // Compile and run the graph
  const finalState = await graph.run({
    formState,
    logs: [],
    activeNode: "START",
    toolCalls: [],
    aiUpdatedFields: {}
  }, onStepCallback);

  return {
    formState: finalState.formState,
    logs: finalState.logs,
    aiUpdatedFields: finalState.aiUpdatedFields,
    finalMessage,
    isSubmitTriggered
  };
}
