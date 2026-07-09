import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Mail, 
  Phone, 
  Calendar, 
  Video, 
  Sparkles, 
  Brain, 
  Check, 
  Plus, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle, 
  ThumbsUp, 
  HelpCircle, 
  Activity, 
  User, 
  Building, 
  Award, 
  BookOpen, 
  SendHorizontal,
  Clock,
  Filter,
  CheckCircle2,
  TrendingUp,
  MapPin,
  Trash2,
  Mic,
  MicOff,
  Download,
  CheckSquare,
  Square,
  AlertTriangle,
  Heart,
  ChevronRight,
  Send,
  Loader2,
  FileText,
  UserPlus,
  Paperclip,
  X,
  Settings
} from 'lucide-react';
import { initialLogs, hcpsList } from './mockData';
import { compileAndRunAgent } from './langgraph';

const renderMessageText = (text) => {
  if (!text) return "";
  const parts = text.split(/\*\*([^*]+)\*\*/g);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return <strong key={idx} className="font-extrabold">{part}</strong>;
    }
    return part;
  });
};

export default function App() {
  // Navigation: 'form' (Log Interaction) | 'history' (Timeline Feed)
  const [activeTab, setActiveTab] = useState('form');

  // LangGraph Agent States
  const [apiSettings, setApiSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('aegis_crm_api_settings');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Failed to load saved API settings:", e);
    }
    return {
      mode: 'simulated', // 'simulated' | 'gemini' | 'openai'
      apiKey: '',
      geminiModel: 'gemini-2.5-flash',
      openaiModel: 'gpt-4o'
    };
  });

  useEffect(() => {
    localStorage.setItem('aegis_crm_api_settings', JSON.stringify(apiSettings));
  }, [apiSettings]);

  const [showSettings, setShowSettings] = useState(false);
  const [langGraphState, setLangGraphState] = useState({
    activeNode: 'START',
    logs: [],
    toolCalls: []
  });

  // CRM Timeline Logs State
  const [logs, setLogs] = useState(initialLogs);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [expandedLogIds, setExpandedLogIds] = useState(new Set([1])); 
  const [selectedDetailLog, setSelectedDetailLog] = useState(null);

  // --- FORM STATES (LEFT COLUMN) ---
  const [hcpSearch, setHcpSearch] = useState('Dr. John Smith, MD');
  const [selectedHcp, setSelectedHcp] = useState({ id: 'hcp-5', name: 'Dr. John Smith, MD', specialty: 'Cardiology', affiliation: 'St. Jude Cardiac Center', status: 'High Value' });
  const [showHcpDropdown, setShowHcpDropdown] = useState(false);
  
  const [interactionType, setInteractionType] = useState('Meeting');
  const [interactionDate, setInteractionDate] = useState('2026-07-08');
  const [interactionTime, setInteractionTime] = useState('18:44');
  
  const [attendeeInput, setAttendeeInput] = useState('');
  const [attendeesList, setAttendeesList] = useState(['Alex Carter (Rep)']);
  
  const [topicsDiscussed, setTopicsDiscussed] = useState('Product X efficiency.');
  const [voiceRecordingState, setVoiceRecordingState] = useState('idle'); // 'idle' | 'recording' | 'transcribing'
  const [voiceTimer, setVoiceTimer] = useState(0);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const recognitionRef = useRef(null);
  const speechTimerRef = useRef(null);

  // Materials Shared Section
  const [materialsShared, setMaterialsShared] = useState(['Brochures']);
  const [showMaterialsDropdown, setShowMaterialsDropdown] = useState(false);
  const availableMaterials = [
    'Brochures',
    'Clinical Trial Outcome Sheets',
    'Efficacy Pamphlets',
    'Safety Registry Data PDF',
    'GI Prescribing Information Brochure'
  ];

  // Samples Distributed Section
  const [samplesDistributed, setSamplesDistributed] = useState([]);
  const [showSamplesDropdown, setShowSamplesDropdown] = useState(false);
  const availableSamples = [
    'CardiaShield 10mg Starter Pack',
    'CardiaShield 5mg Titration Pack',
    'Prodo-X 20mg Starter Pack'
  ];

  // Sentiment & Outcomes Section
  const [sentiment, setSentiment] = useState('Positive');
  const [outcomes, setOutcomes] = useState('');

  // Follow-up Actions State
  const [followUpActions, setFollowUpActions] = useState([
    { text: 'Schedule follow-up cardiology sync', completed: false },
    { text: 'Email efficacy brochure and safety PDF', completed: false }
  ]);

  // AI updated fields for micro-animation highlights
  const [aiUpdatedFields, setAiUpdatedFields] = useState({
    hcp: false,
    sentiment: false,
    materials: false,
    samples: false,
    topics: false,
    outcomes: false,
  });

  const triggerAiHighlight = (field) => {
    setAiUpdatedFields(prev => ({ ...prev, [field]: true }));
    setTimeout(() => {
      setAiUpdatedFields(prev => ({ ...prev, [field]: false }));
    }, 3500);
  };

  // --- AI ASSISTANT CHAT STATES (RIGHT COLUMN) ---
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai-banner',
      text: 'Log interaction details here (e.g., "Met Dr. Smith, discussed Prodo-X efficacy, positive sentiment, shared brochure") or ask for help.',
      timestamp: '06:42 PM'
    },
    {
      sender: 'user',
      text: "Today I met with Dr. Smith and discussed product X efficiency. The sentiment was positive, and I shared the brochures.",
      timestamp: '06:43 PM'
    },
    {
      sender: 'ai-success',
      text: "**Interaction logged successfully!** The details (HCP Name, Date, Sentiment, and Materials) have been automatically populated based on your summary. Would you like me to suggest a specific follow-up action, such as scheduling a meeting?",
      timestamp: '06:44 PM'
    }
  ]);
  const [chatInputValue, setChatInputValue] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);

  // UI Toast State
  const [toastMessage, setToastMessage] = useState(null);

  // Reference for scrolling chat
  const chatEndRef = useRef(null);

  // Filter searchable HCP list
  const filteredHcps = useMemo(() => {
    if (!hcpSearch) return hcpsList;
    return hcpsList.filter(hcp => 
      hcp.name.toLowerCase().includes(hcpSearch.toLowerCase()) ||
      hcp.specialty.toLowerCase().includes(hcpSearch.toLowerCase()) ||
      hcp.affiliation.toLowerCase().includes(hcpSearch.toLowerCase())
    );
  }, [hcpSearch]);

  // Timeline filters and search
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const logType = log.type === 'visit' ? 'visit' : log.type;
      if (selectedFilter !== 'all' && logType !== selectedFilter) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesSubject = log.subject.toLowerCase().includes(query);
        const matchesSummary = log.summary.toLowerCase().includes(query);
        const matchesRep = log.representative.toLowerCase().includes(query);
        const matchesTags = log.tags.some(tag => tag.toLowerCase().includes(query));
        return matchesSubject || matchesSummary || matchesRep || matchesTags;
      }
      return true;
    });
  }, [logs, selectedFilter, searchQuery]);

  // Toggle card expansion
  const toggleExpand = (id) => {
    setExpandedLogIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Delete a log entry
  const handleDeleteLog = (id, e) => {
    e.stopPropagation();
    setLogs(prev => prev.filter(log => log.id !== id));
    if (selectedDetailLog && selectedDetailLog.id === id) {
      setSelectedDetailLog(null);
    }
    showToast('Log entry removed.');
  };

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiTyping]);

  // Handle toast notifications
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Cleanup AI Updated highlights after a timeout
  useEffect(() => {
    const activeHighlights = Object.values(aiUpdatedFields).some(Boolean);
    if (activeHighlights) {
      const timer = setTimeout(() => {
        setAiUpdatedFields({
          hcp: false,
          sentiment: false,
          materials: false,
          samples: false,
          topics: false,
          outcomes: false,
        });
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [aiUpdatedFields]);

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (speechTimerRef.current) clearInterval(speechTimerRef.current);
    };
  }, []);

  const stopAndProcessVoiceNote = async (textToProcess) => {
    setVoiceRecordingState('transcribing');
    
    // Clean up recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch (e) {
        console.error("Error stopping recognition", e);
      }
      recognitionRef.current = null;
    }
    if (speechTimerRef.current) {
      clearInterval(speechTimerRef.current);
      speechTimerRef.current = null;
    }

    setTimeout(async () => {
      // Fallback if no text captured
      const transcription = (textToProcess || '').trim() || "Met Dr. Doe. Presented phase 3 Renal outcome sheets. She raised concerns about senior GI tolerability. Left 5 starter packs of CardiaShield 10mg.";
      
      setVoiceRecordingState('idle');
      setVoiceTranscript('');
      showToast("Voice memo transcribed!");
      
      // Post to Chat
      const timeNow = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      setChatMessages(prev => [...prev, { sender: 'user', text: `[Voice Memo]: ${transcription}`, timestamp: timeNow }]);
      setIsAiTyping(true);

      try {
        const currentFormState = {
          selectedHcp,
          hcpSearch,
          interactionType,
          interactionDate,
          interactionTime,
          topicsDiscussed,
          sentiment,
          outcomes,
          materialsShared,
          samplesDistributed,
          attendeesList,
          followUpActions
        };

        const result = await compileAndRunAgent(
          transcription,
          currentFormState,
          apiSettings,
          (graphState) => {
            setLangGraphState({
              activeNode: graphState.activeNode,
              logs: [...graphState.logs],
              toolCalls: graphState.toolCalls || []
            });
            if (graphState.formState) {
              const fs = graphState.formState;
              if (fs.selectedHcp !== undefined) setSelectedHcp(fs.selectedHcp);
              if (fs.hcpSearch !== undefined) setHcpSearch(fs.hcpSearch);
              if (fs.interactionType !== undefined) setInteractionType(fs.interactionType);
              if (fs.interactionDate !== undefined) setInteractionDate(fs.interactionDate);
              if (fs.interactionTime !== undefined) setInteractionTime(fs.interactionTime);
              if (fs.topicsDiscussed !== undefined) setTopicsDiscussed(fs.topicsDiscussed);
              if (fs.sentiment !== undefined) setSentiment(fs.sentiment);
              if (fs.outcomes !== undefined) setOutcomes(fs.outcomes);
              if (fs.materialsShared !== undefined) setMaterialsShared(fs.materialsShared);
              if (fs.samplesDistributed !== undefined) setSamplesDistributed(fs.samplesDistributed);
              if (fs.attendeesList !== undefined) setAttendeesList(fs.attendeesList);
              if (fs.followUpActions !== undefined) setFollowUpActions(fs.followUpActions);
            }
            if (graphState.aiUpdatedFields) {
              setAiUpdatedFields(graphState.aiUpdatedFields);
            }
          }
        );

        setIsAiTyping(false);
        setChatMessages(prev => [...prev, {
          sender: 'ai-success',
          text: result.finalMessage,
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        }]);
        showToast("Form auto-filled by LangGraph!");
      } catch (err) {
        console.error(err);
        setIsAiTyping(false);
      }
    }, 1200);
  };

  const handleStartVoiceRecording = () => {
    setVoiceTranscript('');
    setVoiceTimer(0);
    setVoiceRecordingState('recording');

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognitionAPI) {
      showToast("Speech recognition is not natively supported in this browser. Using simulation fallback.");
      // Simulated countdown
      let count = 0;
      speechTimerRef.current = setInterval(() => {
        count += 1;
        setVoiceTimer(count);
        if (count >= 5) {
          stopAndProcessVoiceNote("");
        }
      }, 1000);
      return;
    }

    try {
      const rec = new SpeechRecognitionAPI();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const text = final || interim;
        if (text) {
          setVoiceTranscript(text);
        }
      };

      rec.onerror = (e) => {
        console.error("Speech Recognition Error:", e);
        if (e.error === 'no-speech') {
          // ignore
        } else {
          showToast(`Microphone error: ${e.error}. Using simulation fallback.`);
          stopAndProcessVoiceNote("");
        }
      };

      rec.start();
      recognitionRef.current = rec;

      speechTimerRef.current = setInterval(() => {
        setVoiceTimer(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Speech API Init Error:", err);
      showToast("Failed to initialize microphone. Using simulation fallback.");
      let count = 0;
      speechTimerRef.current = setInterval(() => {
        count += 1;
        setVoiceTimer(count);
        if (count >= 5) {
          stopAndProcessVoiceNote("");
        }
      }, 1000);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  // Add attendee tag
  const handleAddAttendee = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = attendeeInput.trim().replace(/,$/, '');
      if (val && !attendeesList.includes(val)) {
        setAttendeesList([...attendeesList, val]);
      }
      setAttendeeInput('');
    }
  };

  const removeAttendee = (name) => {
    setAttendeesList(attendeesList.filter(n => n !== name));
  };

  // Add material
  const addMaterial = (item) => {
    if (!materialsShared.includes(item)) {
      setMaterialsShared([...materialsShared, item]);
    }
    setShowMaterialsDropdown(false);
  };

  const removeMaterial = (item) => {
    setMaterialsShared(materialsShared.filter(i => i !== item));
  };

  // Add sample
  const addSample = (item) => {
    if (!samplesDistributed.includes(item)) {
      setSamplesDistributed([...samplesDistributed, item]);
    }
    setShowSamplesDropdown(false);
  };

  const removeSample = (item) => {
    setSamplesDistributed(samplesDistributed.filter(i => i !== item));
  };

  // Toggle follow-up action completion state
  const toggleFollowUpAction = (index) => {
    setFollowUpActions(prev => 
      prev.map((act, i) => i === index ? { ...act, completed: !act.completed } : act)
    );
  };



  // Form submission (Save Log)
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!selectedHcp) {
      showToast("Error: Please select a valid HCP from the searchable list.");
      return;
    }

    const newLogEntry = {
      id: Date.now(),
      type: interactionType.toLowerCase() === 'meeting' ? 'visit' : interactionType.toLowerCase(),
      date: interactionDate,
      time: interactionTime,
      representative: 'Alex Carter',
      subject: `Logged: ${interactionType} - ${selectedHcp.name}`,
      sentiment: sentiment.toLowerCase(),
      tags: [
        ...(materialsShared.length > 0 ? materialsShared.map(m => m.substring(0, 15)) : []),
        ...(samplesDistributed.length > 0 ? samplesDistributed.map(s => s.substring(0, 15)) : []),
        'Standard Log'
      ],
      summary: topicsDiscussed || 'No topics summary registered.',
      details: [
        topicsDiscussed || 'Logged interaction details via structured CRM form.',
        outcomes || 'No specific outcomes noted.'
      ],
      nextSteps: ['Follow up on actions specified during ' + interactionType],
      objections: [],
      samplesDropped: samplesDistributed,
      attachments: materialsShared.map(m => ({ name: m + '.pdf', size: '1.2 MB', dateAdded: 'Today' })),
      transcript: `[Form Recorded Entry]: Interaction logged by Rep Alex Carter with ${selectedHcp.name} (${selectedHcp.specialty}) at ${selectedHcp.affiliation}.\nAttendees: ${attendeesList.join(', ')}.\nTopics Discussed: ${topicsDiscussed}\nSentiment: ${sentiment}\nOutcomes: ${outcomes}`
    };

    setLogs(prev => [newLogEntry, ...prev]);
    showToast("Interaction Logged successfully to CRM Database!");
    
    // Auto reset form
    setSelectedHcp(null);
    setHcpSearch('');
    setTopicsDiscussed('');
    setMaterialsShared([]);
    setSamplesDistributed([]);
    setSentiment('Positive');
    setOutcomes('');
    setAttendeesList(['Alex Carter (Rep)']);
    setFollowUpActions([
      { text: 'Schedule follow-up cardiology sync', completed: false },
      { text: 'Email efficacy brochure and safety PDF', completed: false }
    ]);
    setAiUpdatedFields({
      hcp: false,
      sentiment: false,
      materials: false,
      samples: false,
      topics: false,
      outcomes: false,
    });

    // Swap tabs to let them see it in the stream
    setTimeout(() => {
      setActiveTab('history');
    }, 800);
  };

  const handleClearForm = () => {
    setSelectedHcp(null);
    setHcpSearch('');
    setTopicsDiscussed('');
    setMaterialsShared([]);
    setSamplesDistributed([]);
    setSentiment('Positive');
    setOutcomes('');
    setAttendeesList(['Alex Carter (Rep)']);
    setFollowUpActions([
      { text: 'Schedule follow-up cardiology sync', completed: false },
      { text: 'Email efficacy brochure and safety PDF', completed: false }
    ]);
    setAiUpdatedFields({
      hcp: false,
      sentiment: false,
      materials: false,
      samples: false,
      topics: false,
      outcomes: false,
    });
    showToast("Form cleared successfully.");
  };

  // Chat message submit & LangGraph compiler trigger
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInputValue.trim()) return;

    const userText = chatInputValue;
    const timeNow = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    // Append User Message
    setChatMessages(prev => [...prev, { sender: 'user', text: userText, timestamp: timeNow }]);
    setChatInputValue('');
    setIsAiTyping(true);

    try {
      const currentFormState = {
        selectedHcp,
        hcpSearch,
        interactionType,
        interactionDate,
        interactionTime,
        topicsDiscussed,
        sentiment,
        outcomes,
        materialsShared,
        samplesDistributed,
        attendeesList,
        followUpActions
      };

      const result = await compileAndRunAgent(
        userText,
        currentFormState,
        apiSettings,
        (graphState) => {
          // Live state progress callback
          setLangGraphState({
            activeNode: graphState.activeNode,
            logs: [...graphState.logs],
            toolCalls: graphState.toolCalls || []
          });

          if (graphState.formState) {
            const fs = graphState.formState;
            if (fs.selectedHcp !== undefined) setSelectedHcp(fs.selectedHcp);
            if (fs.hcpSearch !== undefined) setHcpSearch(fs.hcpSearch);
            if (fs.interactionType !== undefined) setInteractionType(fs.interactionType);
            if (fs.interactionDate !== undefined) setInteractionDate(fs.interactionDate);
            if (fs.interactionTime !== undefined) setInteractionTime(fs.interactionTime);
            if (fs.topicsDiscussed !== undefined) setTopicsDiscussed(fs.topicsDiscussed);
            if (fs.sentiment !== undefined) setSentiment(fs.sentiment);
            if (fs.outcomes !== undefined) setOutcomes(fs.outcomes);
            if (fs.materialsShared !== undefined) setMaterialsShared(fs.materialsShared);
            if (fs.samplesDistributed !== undefined) setSamplesDistributed(fs.samplesDistributed);
            if (fs.attendeesList !== undefined) setAttendeesList(fs.attendeesList);
            if (fs.followUpActions !== undefined) setFollowUpActions(fs.followUpActions);
          }

          if (graphState.aiUpdatedFields) {
            setAiUpdatedFields(graphState.aiUpdatedFields);
          }
        }
      );

      setIsAiTyping(false);

      // Append AI response bubble
      setChatMessages(prev => [...prev, {
        sender: 'ai-success',
        text: result.finalMessage,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      }]);

      if (result.isSubmitTriggered) {
        showToast("CRM Form Submitted by LangGraph Agent!");
        
        // Save the interaction log entry
        const matchedHcp = result.formState.selectedHcp || selectedHcp;
        const newLogEntry = {
          id: Date.now(),
          type: result.formState.interactionType?.toLowerCase() === 'meeting' ? 'visit' : (result.formState.interactionType?.toLowerCase() || 'visit'),
          date: result.formState.interactionDate || interactionDate,
          time: result.formState.interactionTime || interactionTime,
          representative: 'Alex Carter',
          subject: `Logged: ${result.formState.interactionType || interactionType} - ${matchedHcp?.name || 'Dr. John Smith, MD'}`,
          sentiment: (result.formState.sentiment || sentiment).toLowerCase(),
          tags: [
            ...(result.formState.materialsShared?.length > 0 ? result.formState.materialsShared.map(m => m.substring(0, 15)) : []),
            ...(result.formState.samplesDistributed?.length > 0 ? result.formState.samplesDistributed.map(s => s.substring(0, 15)) : []),
            'LangGraph Agent'
          ],
          summary: result.formState.topicsDiscussed || 'No topics summary registered.',
          details: [
            result.formState.topicsDiscussed || 'Logged interaction details via LangGraph agent tool call.',
            result.formState.outcomes || 'No specific outcomes noted.'
          ],
          nextSteps: ['Follow up on actions specified during agent call'],
          objections: [],
          samplesDropped: result.formState.samplesDistributed || [],
          attachments: (result.formState.materialsShared || []).map(m => ({ name: m + '.pdf', size: '1.2 MB', dateAdded: 'Today' })),
          transcript: `[LangGraph Agent Submission]: Interaction logged by Rep Alex Carter with ${matchedHcp?.name} at ${matchedHcp?.affiliation}.\nTopics Discussed: ${result.formState.topicsDiscussed}\nSentiment: ${result.formState.sentiment}`
        };

        setLogs(prev => [newLogEntry, ...prev]);

        // Auto reset form
        setSelectedHcp(null);
        setHcpSearch('');
        setTopicsDiscussed('');
        setMaterialsShared([]);
        setSamplesDistributed([]);
        setSentiment('Positive');
        setOutcomes('');
        setAttendeesList(['Alex Carter (Rep)']);
        setFollowUpActions([
          { text: 'Schedule follow-up cardiology sync', completed: false },
          { text: 'Email efficacy brochure and safety PDF', completed: false }
        ]);

        // Switch to history tab
        setTimeout(() => {
          setActiveTab('history');
        }, 1200);
      } else {
        showToast("Form auto-filled by LangGraph!");
      }

    } catch (err) {
      console.error(err);
      setIsAiTyping(false);
      setChatMessages(prev => [...prev, {
        sender: 'ai-banner',
        text: "❌ Error executing LangGraph: " + err.message,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      }]);
    }
  };

  // Helper styles mapping
  const getLogTypeInfo = (type) => {
    switch (type) {
      case 'visit':
        return {
          icon: <User className="w-4 h-4 text-blue-600" />,
          bgColor: 'bg-blue-50 border-blue-100',
          label: 'In-Person Visit'
        };
      case 'email':
        return {
          icon: <Mail className="w-4 h-4 text-indigo-600" />,
          bgColor: 'bg-indigo-50 border-indigo-100',
          label: 'Email'
        };
      case 'call':
        return {
          icon: <Phone className="w-4 h-4 text-emerald-600" />,
          bgColor: 'bg-emerald-50 border-emerald-100',
          label: 'Phone Call'
        };
      case 'webinar':
        return {
          icon: <Video className="w-4 h-4 text-amber-600" />,
          bgColor: 'bg-amber-50 border-amber-100',
          label: 'Webinar'
        };
      default:
        return {
          icon: <Activity className="w-4 h-4 text-slate-600" />,
          bgColor: 'bg-slate-50 border-slate-100',
          label: 'Interaction'
        };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased relative">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-sm px-4 py-3 rounded-lg shadow-xl flex items-center space-x-3 transition-all duration-300 border border-slate-800 animate-bounce">
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Global CRM Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-slate-900 rounded-lg text-white shadow-md">
              <Brain className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-base">Aegis<span className="text-indigo-600">CRM</span></span>
              <span className="ml-2 px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] uppercase tracking-wider font-semibold rounded-md border border-indigo-200">HCP AI-First</span>
            </div>
          </div>

          {/* PAGE NAVIGATION TABS */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setActiveTab('form')}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                activeTab === 'form' 
                  ? 'bg-white text-indigo-600 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log Interaction Form
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                activeTab === 'history' 
                  ? 'bg-white text-indigo-600 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              CRM History Feed ({logs.length})
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Field Rep</span>
              <span className="text-xs font-semibold text-slate-700">Alex Carter</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center font-bold text-xs shadow-inner">
              AC
            </div>
          </div>
        </div>
      </header>

      {/* Main Page Area */}
      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* --- TAB A: LOG HCP INTERACTION FORM (SPLIT-SCREEN 70/30) --- */}
        {activeTab === 'form' && (
          <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-stretch lg:h-[calc(100vh-160px)] lg:max-h-[850px] lg:min-h-[600px]">
            
            {/* LEFT COLUMN: THE DATA LOG FORM (70% width -> 7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-xl shadow-xs border border-slate-200 p-6 flex flex-col h-full overflow-hidden">
              
              <div className="border-b border-slate-100 pb-4 shrink-0">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">Log HCP Interaction</h1>
                <p className="text-xs text-slate-500 mt-1">Complete the clinical fields below or use the AI Assistant panel to expedite entry.</p>
              </div>

              <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto pr-1 py-4 space-y-6 scrollbar-thin">
                
                {/* SECTION 1: INTERACTION DETAILS */}
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-600 border-b border-slate-100 pb-1">
                    A. Interaction Details
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* Searchable HCP Dropdown/Combobox */}
                    <div className="relative space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-655 block">HCP Name <span className="text-red-500">*</span></label>
                        {aiUpdatedFields.hcp && (
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-250 animate-pulse flex items-center gap-1 font-bold animate-slide-in">
                            <span>✨ AI Updated</span>
                          </span>
                        )}
                      </div>
                      <div className={`relative rounded-lg transition-all duration-300 ${
                        aiUpdatedFields.hcp ? 'ring-2 ring-emerald-500/35 border-emerald-500' : ''
                      }`}>
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="Search or select HCP..."
                          className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-805 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium cursor-text"
                          value={hcpSearch}
                          onChange={(e) => {
                            setHcpSearch(e.target.value);
                            setShowHcpDropdown(true);
                            if (selectedHcp && e.target.value !== selectedHcp.name) {
                              setSelectedHcp(null);
                            }
                          }}
                          onFocus={() => setShowHcpDropdown(true)}
                        />
                        {selectedHcp && (
                          <span className="absolute right-3 top-2 text-xs font-bold text-emerald-600">✓ Selected</span>
                        )}
                      </div>

                      {/* Filtered Dropdown list */}
                      {showHcpDropdown && !selectedHcp && (
                        <div className="absolute z-25 w-full mt-1 bg-white border border-slate-250 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                          {filteredHcps.length === 0 ? (
                            <div className="p-3 text-xs text-slate-400 italic">No healthcare professionals found.</div>
                          ) : (
                            filteredHcps.map((hcp) => (
                              <div
                                key={hcp.id}
                                onClick={() => {
                                  setSelectedHcp(hcp);
                                  setHcpSearch(hcp.name);
                                  setShowHcpDropdown(false);
                                }}
                                className="p-2.5 text-xs hover:bg-indigo-50/50 cursor-pointer flex items-center justify-between transition-colors"
                              >
                                <div>
                                  <p className="font-bold text-slate-800">{hcp.name}</p>
                                  <p className="text-[10px] text-slate-400">{hcp.specialty} • {hcp.affiliation}</p>
                                </div>
                                <span className="px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded text-[9px] font-medium">{hcp.status}</span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    {/* Interaction Type Dropdown */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-655 block">Interaction Type</label>
                      <div className="relative">
                        <select
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 cursor-pointer appearance-none transition-all font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          value={interactionType}
                          onChange={(e) => setInteractionType(e.target.value)}
                        >
                          <option>Meeting</option>
                          <option>Call</option>
                          <option>Email</option>
                          <option>Webinar</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    {/* Date Picker */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-655 block">Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          className="w-full px-3 py-2 pr-8 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 cursor-pointer transition-all font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          value={interactionDate}
                          onChange={(e) => setInteractionDate(e.target.value)}
                        />
                        <Calendar className="absolute right-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    {/* Time Picker */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-655 block">Time</label>
                      <input
                        type="time"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 cursor-pointer transition-all font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        value={interactionTime}
                        onChange={(e) => setInteractionTime(e.target.value)}
                      />
                    </div>

                  </div>

                  {/* Attendees Multi-select Tag Field */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-655 block">Attendees</label>
                    <div className="p-2 border border-slate-200 rounded-lg bg-white flex flex-wrap gap-1.5 items-center min-h-10 cursor-text focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
                      {attendeesList.map((name, i) => (
                        <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded flex items-center space-x-1 border border-indigo-100 animate-slide-in">
                          <span>{name}</span>
                          <button
                            type="button"
                            onClick={() => removeAttendee(name)}
                            className="text-slate-450 hover:text-red-500 font-black text-[10px] cursor-pointer"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                      <input
                        type="text"
                        placeholder="Type name and press Enter..."
                        className="flex-grow bg-transparent border-none focus:outline-none text-xs min-w-28 py-0.5 px-1 text-slate-705 cursor-text"
                        value={attendeeInput}
                        onChange={(e) => setAttendeeInput(e.target.value)}
                        onKeyDown={handleAddAttendee}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">Press enter or comma (,) to add an attendee.</span>
                  </div>

                  {/* Topics Discussed Section */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-650 block">Topics Discussed</label>
                      {aiUpdatedFields.topics && (
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 animate-pulse flex items-center gap-1 font-bold animate-slide-in">
                          <span>✨ AI Updated</span>
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      placeholder="Describe clinical topics discussed..."
                      className={`w-full p-3 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white text-slate-700 transition-all font-sans leading-relaxed ${
                        aiUpdatedFields.topics ? 'ring-2 ring-emerald-500/35 border-emerald-500 bg-emerald-50/5' : 'border-slate-200 hover:bg-slate-50 focus:bg-white'
                      }`}
                      value={topicsDiscussed}
                      onChange={(e) => setTopicsDiscussed(e.target.value)}
                    ></textarea>

                    {/* Voice Action Link Summary */}
                    <div className="pt-0.5">
                      {voiceRecordingState === 'recording' ? (
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-650"></span>
                            </span>
                            <span className="text-xs text-red-600 font-bold animate-pulse">Recording ({voiceTimer}s)... Speaking...</span>
                            <button
                              type="button"
                              onClick={() => stopAndProcessVoiceNote(voiceTranscript)}
                              className="text-[10px] text-red-650 bg-red-50 hover:bg-red-100 px-2 py-1 rounded border border-red-200 font-bold transition-all cursor-pointer shadow-xs flex items-center space-x-1"
                            >
                              <span>⏹️ Stop & Process</span>
                            </button>
                          </div>
                          {voiceTranscript && (
                            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 max-h-20 overflow-y-auto leading-relaxed shadow-inner">
                              <span className="font-bold text-indigo-650 block text-[9px] uppercase tracking-wider mb-0.5">Live Voice Transcript Preview:</span>
                              "{voiceTranscript}"
                            </div>
                          )}
                        </div>
                      ) : voiceRecordingState === 'transcribing' ? (
                        <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>AI is transcribing voice file...</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStartVoiceRecording}
                          disabled={isAiTyping}
                          className={`text-xs text-blue-600 hover:text-blue-800 bg-blue-50/60 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-200/50 font-bold flex items-center space-x-1.5 transition-all duration-150 shadow-xs ${
                            isAiTyping ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        >
                          <span>🎙️ Start Real Microphone (Requires Consent)</span>
                        </button>
                      )}
                    </div>
                  </div>

                </div>

                {/* SECTION 2: MATERIALS SHARED / SAMPLES DISTRIBUTED */}
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">
                      Materials Shared / Samples Distributed
                    </h2>
                    {(aiUpdatedFields.materials || aiUpdatedFields.samples) && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 animate-pulse flex items-center gap-1 font-bold animate-slide-in">
                        <span>✨ AI Updated</span>
                      </span>
                    )}
                  </div>

                  {/* Sub-section 1: Materials Shared */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Materials Shared</div>
                    <div className={`flex items-center justify-between p-3 bg-slate-50 rounded-lg border transition-all duration-200 ${
                      aiUpdatedFields.materials ? 'ring-2 ring-emerald-500/35 border-emerald-500 bg-emerald-50/5' : 'border-slate-200/60'
                    }`}>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {materialsShared.length === 0 ? (
                          <span className="text-xs text-slate-400 italic">No materials added.</span>
                        ) : (
                          materialsShared.map((item, idx) => (
                            <span 
                              key={idx} 
                              className="px-2.5 py-1 bg-white text-slate-400 text-xs font-semibold rounded-lg flex items-center space-x-1 border border-slate-200 shadow-xs animate-slide-in"
                            >
                              <span>{item}</span>
                              <button
                                type="button"
                                onClick={() => removeMaterial(item)}
                                className="text-slate-405 hover:text-red-500 ml-1.5 font-bold text-[10px] cursor-pointer"
                              >
                                ✕
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowMaterialsDropdown(!showMaterialsDropdown)}
                          className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center space-x-1.5 shadow-xs cursor-pointer"
                        >
                          <span>🔍 Search/Add</span>
                        </button>
                        {showMaterialsDropdown && (
                          <div className="absolute right-0 z-20 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1 divide-y divide-slate-100 animate-slide-in">
                            {availableMaterials.map((item, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => addMaterial(item)}
                                className="w-full text-left px-3.5 py-2 text-xs hover:bg-indigo-50/50 text-slate-705 font-semibold block transition-colors cursor-pointer"
                              >
                                {item}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Sub-section 2: Samples Distributed */}
                  <div className="space-y-2 pt-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Samples Distributed</div>
                    <div className={`flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200 transition-all duration-200`}>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {samplesDistributed.length === 0 ? (
                          <span className="text-xs text-slate-405 italic">No samples added.</span>
                        ) : (
                          samplesDistributed.map((item, idx) => (
                            <span 
                              key={idx} 
                              className="px-2.5 py-1 bg-white text-slate-600 text-xs font-semibold rounded-lg flex items-center space-x-1 border border-slate-200 shadow-xs animate-slide-in"
                            >
                              <span>{item}</span>
                              <button
                                type="button"
                                onClick={() => removeSample(item)}
                                className="text-slate-405 hover:text-red-500 ml-1.5 font-bold text-[10px] cursor-pointer"
                              >
                                ✕
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowSamplesDropdown(!showSamplesDropdown)}
                          className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center space-x-1.5 shadow-xs cursor-pointer"
                        >
                          <span>+ Add Sample</span>
                        </button>
                        {showSamplesDropdown && (
                          <div className="absolute right-0 z-20 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1 divide-y divide-slate-100 animate-slide-in">
                            {availableSamples.map((item, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => addSample(item)}
                                className="w-full text-left px-3.5 py-2 text-xs hover:bg-indigo-50/50 text-slate-705 font-semibold block transition-colors cursor-pointer"
                              >
                                {item}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: OBSERVED/INFERRED HCP SENTIMENT */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-800 block">
                      Observed/Inferred HCP Sentiment
                    </label>
                    {aiUpdatedFields.sentiment && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 animate-pulse flex items-center gap-1 font-bold animate-slide-in">
                        <span>✨ AI Updated</span>
                      </span>
                    )}
                  </div>
                  <div className={`flex items-center space-x-3 rounded-lg transition-all duration-300 ${
                    aiUpdatedFields.sentiment ? 'ring-2 ring-emerald-500/35 border-emerald-500 bg-emerald-50/5 p-1' : ''
                  }`}>
                    {[
                      { value: 'Positive', emoji: '😄', label: 'Positive', activeColor: 'bg-indigo-55/60 border-indigo-650 text-indigo-900 ring-2 ring-indigo-500/20', inactiveColor: 'bg-white border-slate-200 text-slate-455 hover:bg-slate-50' },
                      { value: 'Neutral', emoji: '😐', label: 'Neutral', activeColor: 'bg-indigo-55/60 border-indigo-650 text-indigo-900 ring-2 ring-indigo-500/20', inactiveColor: 'bg-white border-slate-200 text-slate-455 hover:bg-slate-50' },
                      { value: 'Negative', emoji: '😡', label: 'Negative', activeColor: 'bg-indigo-55/60 border-indigo-650 text-indigo-900 ring-2 ring-indigo-500/20', inactiveColor: 'bg-white border-slate-200 text-slate-455 hover:bg-slate-50' }
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setSentiment(option.value)}
                        className={`flex items-center space-x-2 px-4 py-2.5 border rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
                          sentiment === option.value ? option.activeColor : option.inactiveColor
                        }`}
                      >
                        <span className="text-sm">{option.emoji}</span>
                        <span>{option.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* SECTION 4: OUTCOMES */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-800 block">
                      Outcomes
                    </label>
                    {aiUpdatedFields.outcomes && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 animate-pulse flex items-center gap-1 font-bold animate-slide-in">
                        <span>✨ AI Updated</span>
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Key outcomes or agreements..."
                    className={`w-full p-3 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white text-slate-705 transition-all font-sans leading-relaxed placeholder:text-slate-400 ${
                      aiUpdatedFields.outcomes ? 'ring-2 ring-emerald-500/35 border-emerald-500 bg-emerald-50/5' : 'border-slate-200 hover:bg-slate-50 focus:bg-white'
                    }`}
                    value={outcomes}
                    onChange={(e) => setOutcomes(e.target.value)}
                  ></textarea>
                </div>

                {/* SECTION 5: FOLLOW-UP ACTIONS */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Follow-up Actions
                  </h2>
                  {followUpActions.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No follow-up actions generated yet.</p>
                  ) : (
                    <div className="space-y-2 mt-2">
                      {followUpActions.map((action, i) => (
                        <div key={i} className="flex items-center space-x-2.5 p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-all cursor-pointer">
                          <input
                            type="checkbox"
                            checked={action.completed}
                            onChange={() => toggleFollowUpAction(i)}
                            className="h-3.5 w-3.5 text-indigo-650 border-slate-300 rounded cursor-pointer"
                          />
                          <span className={`text-xs transition-all ${
                            action.completed ? 'line-through text-slate-405' : 'text-slate-700 font-semibold'
                          }`}>
                            {action.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submit Action Block */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm cursor-pointer transition-colors"
                  >
                    Save Interaction Log
                  </button>
                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="py-2.5 px-6 bg-white hover:bg-slate-50 text-slate-705 font-bold text-xs uppercase tracking-wider rounded-lg border border-slate-300 cursor-pointer transition-colors shadow-xs"
                  >
                    Clear Form
                  </button>
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN: AI ASSISTANT PANEL (30% width -> 3 cols) */}
            <div className="lg:col-span-3 bg-white rounded-xl shadow-xs border border-slate-200 flex flex-col h-full overflow-hidden lg:h-full h-[620px]">
              
              {/* Sidebar Tabs Header */}
              <div className="p-4 border-b border-slate-100 flex flex-col bg-white shrink-0">
                <div className="flex items-start justify-between">
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-2">
                      <span className="text-xl">🤖</span>
                      <span className="font-extrabold text-blue-600 text-lg tracking-tight">AI Assistant</span>
                    </div>
                    <span className="text-xs text-slate-500 mt-1 font-medium">Log Interaction details here via chat</span>
                  </div>
                  
                  {/* Gear Settings Button */}
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    disabled={isAiTyping}
                    className={`p-1.5 rounded-lg transition-colors mt-0.5 ${
                      isAiTyping ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      showSettings ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'text-slate-400 hover:text-slate-650 hover:bg-slate-100'
                    }`}
                    title={isAiTyping ? "Settings locked while agent runs" : "Configure API / Model settings"}
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Collapsible API Settings Panel */}
              {showSettings && (
                <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2.5 animate-slide-in text-[11px] shrink-0">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                    <span className="font-bold text-slate-700">API Settings</span>
                    <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600 text-[10px] font-bold">✕ Close</button>
                  </div>

                  <div className="space-y-1">
                    <span className="font-bold text-slate-600 block">LLM Provider Mode</span>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { mode: 'simulated', label: 'Simulated' },
                        { mode: 'gemini', label: 'Gemini API' },
                        { mode: 'openai', label: 'OpenAI' }
                      ].map((item) => (
                        <button
                          key={item.mode}
                          onClick={() => setApiSettings(prev => ({ ...prev, mode: item.mode }))}
                          disabled={isAiTyping}
                          className={`py-1 rounded text-center border font-bold ${
                            isAiTyping ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                          } ${
                            apiSettings.mode === item.mode
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100/50'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {apiSettings.mode !== 'simulated' && (
                    <>
                      <div className="space-y-1">
                        <span className="font-bold text-slate-600 block">API Key</span>
                        <input
                          type="password"
                          placeholder={`Enter your ${apiSettings.mode === 'gemini' ? 'Gemini' : 'OpenAI'} API key...`}
                          disabled={isAiTyping}
                          className={`w-full px-2.5 py-1.5 border border-slate-250 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white font-mono text-[10px] ${
                            isAiTyping ? 'opacity-40 cursor-not-allowed bg-slate-50' : ''
                          }`}
                          value={apiSettings.apiKey}
                          onChange={(e) => setApiSettings(prev => ({ ...prev, apiKey: e.target.value }))}
                        />
                      </div>
                      
                      <div className="space-y-1">
                        <span className="font-bold text-slate-600 block">Active Model</span>
                        {apiSettings.mode === 'gemini' ? (
                          <select
                            disabled={isAiTyping}
                            className={`w-full px-2 py-1 border border-slate-200 rounded bg-white text-slate-705 focus:outline-none ${
                              isAiTyping ? 'opacity-40 cursor-not-allowed bg-slate-50' : ''
                            }`}
                            value={apiSettings.geminiModel}
                            onChange={(e) => setApiSettings(prev => ({ ...prev, geminiModel: e.target.value }))}
                          >
                            <option>gemini-2.5-flash</option>
                            <option>gemini-2.5-pro</option>
                            <option>gemini-1.5-flash</option>
                          </select>
                        ) : (
                          <select
                            disabled={isAiTyping}
                            className={`w-full px-2 py-1 border border-slate-200 rounded bg-white text-slate-705 focus:outline-none ${
                              isAiTyping ? 'opacity-40 cursor-not-allowed bg-slate-50' : ''
                            }`}
                            value={apiSettings.openaiModel}
                            onChange={(e) => setApiSettings(prev => ({ ...prev, openaiModel: e.target.value }))}
                          >
                            <option>gpt-4o</option>
                            <option>gpt-4o-mini</option>
                            <option>gpt-3.5-turbo</option>
                          </select>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Chat sub-pane */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {/* Messages Loop */}
                {chatMessages.map((msg, i) => {
                  if (msg.sender === 'ai-banner') {
                    return (
                      <div key={i} className="p-4 bg-[#e6f6fd] text-slate-700 rounded-[14px] text-xs leading-relaxed w-full font-normal shadow-xs">
                        {renderMessageText(msg.text)}
                      </div>
                    );
                  }
                  
                  if (msg.sender === 'ai-success') {
                    const displayText = msg.text.startsWith('✅') ? msg.text : `✅ ${msg.text}`;
                    return (
                      <div key={i} className="p-4 bg-[#eefcf2] border border-[#dcfce7] text-[#166534] rounded-[14px] text-xs leading-relaxed w-full font-normal shadow-xs animate-slide-in">
                        {renderMessageText(displayText)}
                      </div>
                    );
                  }

                  // User or standard messages are rendered as full-width blocks with a blue left-border
                  return (
                    <div key={i} className="w-full animate-slide-in">
                      <div className="p-4 bg-[#f8fafc] border-l-[4px] border-[#0070f3] text-slate-705 rounded-[10px] text-xs leading-relaxed w-full font-normal shadow-xs">
                        {renderMessageText(msg.text)}
                      </div>
                    </div>
                  );
                })}

                {/* Simulated AI Typing Loader */}
                {isAiTyping && (
                  <div className="flex items-center space-x-2 bg-white border border-slate-150 p-2.5 rounded-lg text-xs text-slate-400 w-fit animate-pulse shadow-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                    <span>AI Agent running LangGraph...</span>
                  </div>
                )}
                
                <div ref={chatEndRef}></div>
              </div>

              {/* Chat Input Bar */}
              <form onSubmit={handleChatSubmit} className="p-3 border-t border-slate-150 bg-white flex items-stretch space-x-2.5 shrink-0">
                <textarea
                  placeholder={isAiTyping ? "Agent running..." : "Describe Interaction..."}
                  className="flex-grow px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white transition-all font-mono min-h-[48px] max-h-[120px] resize-none leading-normal text-slate-700"
                  rows={1}
                  value={chatInputValue}
                  onChange={(e) => setChatInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleChatSubmit(e);
                    }
                  }}
                  disabled={isAiTyping}
                />
                <button
                  type="submit"
                  disabled={isAiTyping || !chatInputValue.trim()}
                  className="px-4 py-2 bg-[#0070f3] hover:bg-blue-700 disabled:opacity-50 text-white rounded-[24px] transition-colors flex items-center justify-center shrink-0 shadow-sm cursor-pointer select-none min-w-[64px] min-h-[48px]"
                >
                  <div className="flex flex-col items-center justify-center text-center leading-tight">
                    <span className="text-sm font-bold tracking-wider">A</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">Log</span>
                  </div>
                </button>
              </form>
            </div>

          </div>
        )}

        {/* --- TAB B: CRM HISTORICAL FEED TIMELINE (65% / 35% VIEW) --- */}
        {activeTab === 'history' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Timeline Stream (65% width) */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Search & Filter Controls */}
              <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200 flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
                
                {/* Search */}
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search logs, subject, or reps..." 
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs bg-slate-50/50 hover:bg-slate-50 transition-colors"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {/* Filter Pill List */}
                <div className="flex items-center gap-1 overflow-x-auto">
                  <button 
                    onClick={() => setSelectedFilter('all')}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                      selectedFilter === 'all' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white text-slate-650 border-slate-200'
                    }`}
                  >
                    All
                  </button>
                  <button 
                    onClick={() => setSelectedFilter('visit')}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                      selectedFilter === 'visit' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white text-slate-650 border-slate-200'
                    }`}
                  >
                    Visits
                  </button>
                  <button 
                    onClick={() => setSelectedFilter('call')}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                      selectedFilter === 'call' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white text-slate-650 border-slate-200'
                    }`}
                  >
                    Calls
                  </button>
                </div>
              </div>

              {/* Timeline cards stack */}
              <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-6 before:w-0.5 before:bg-slate-200">
                {filteredLogs.map((log) => {
                  const typeInfo = getLogTypeInfo(log.type);
                  const isExpanded = expandedLogIds.has(log.id);

                  return (
                    <div 
                      key={log.id} 
                      className={`bg-white rounded-xl shadow-xs border transition-all duration-200 relative overflow-hidden group ${
                        isExpanded ? 'ring-1 ring-indigo-500/20 border-indigo-200' : 'hover:border-slate-300 border-slate-200'
                      }`}
                    >
                      {/* Log Header click */}
                      <div 
                        onClick={() => toggleExpand(log.id)}
                        className="p-4 flex items-start justify-between cursor-pointer select-none space-x-3"
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${typeInfo.bgColor}`}>
                            {typeInfo.icon}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-semibold">
                              <span className="uppercase">{typeInfo.label}</span>
                              <span>•</span>
                              <span>{log.date} @ {log.time}</span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors mt-0.5">{log.subject}</h4>
                            <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{log.summary}</p>
                          </div>
                        </div>
                        <div className="text-slate-400">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>

                      {/* Log Expanded Info */}
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-3 bg-slate-50/20 border-t border-slate-100 text-xs space-y-3">
                          <p className="font-semibold text-slate-700 leading-relaxed">{log.summary}</p>
                          
                          {/* Bullet points */}
                          <div className="space-y-1">
                            <span className="font-bold text-[10px] uppercase text-slate-400 tracking-wider">Details</span>
                            <ul className="list-disc pl-4 space-y-1">
                              {log.details.map((d, i) => <li key={i} className="text-slate-600">{d}</li>)}
                            </ul>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setSelectedDetailLog(log)}
                              className="text-indigo-600 hover:text-indigo-850 font-bold flex items-center space-x-1"
                            >
                              <span>View Full Transcript</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <button 
                              onClick={(e) => handleDeleteLog(log.id, e)}
                              className="text-red-500 hover:text-red-700 font-semibold"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>

            {/* Quick stats mini sidebar */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
              <h3 className="font-bold text-slate-800 text-sm border-b border-slate-150 pb-2">HCP Snapshot</h3>
              
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Target Physician</span>
                  <span className="font-bold text-slate-800 block text-sm mt-0.5">Dr. Jane Doe, MD</span>
                  <span className="text-slate-500">KOL, Cardiovascular Specialty</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Affiliation</span>
                  <span className="text-slate-700 font-medium block">St. Jude Cardiac Center</span>
                </div>
                <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-lg text-indigo-900 leading-relaxed font-medium">
                  💡 <strong>Relationship Status:</strong> Dr. Doe responded positively to safety metrics. Flagged side effect titration follow-up as the next priority target.
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* DETAILED LOG TRANSCRIPT DRAWER */}
      {selectedDetailLog && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div onClick={() => setSelectedDetailLog(null)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"></div>
          <div className="relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col z-10 border-l border-slate-200 animate-slide-in">
            <div className="p-4 sm:p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-base">Interaction Transcript details</h3>
              <button onClick={() => setSelectedDetailLog(null)} className="text-slate-450 hover:text-slate-705 font-bold">✕ Close</button>
            </div>
            
            <div className="flex-grow p-4 sm:p-6 overflow-y-auto space-y-6 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Subject</span>
                <p className="text-sm font-bold text-slate-850">{selectedDetailLog.subject}</p>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Conversation Transcript Log</span>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 leading-relaxed max-h-96 overflow-y-auto">
                  {selectedDetailLog.transcript.split('\n').map((line, i) => (
                    <div key={i} className="p-2 border-b border-slate-100 last:border-0">{line}</div>
                  ))}
                </div>
              </div>

              {selectedDetailLog.samplesDropped && selectedDetailLog.samplesDropped.length > 0 && (
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Samples dropped</span>
                  <ul className="list-disc pl-4 font-semibold text-slate-700">
                    {selectedDetailLog.samplesDropped.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-150 bg-slate-50 flex justify-end">
              <button onClick={() => setSelectedDetailLog(null)} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs uppercase tracking-wider">
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-400 mt-12 shrink-0">
        <p>© 2026 AegisCRM HCP Log Module. Built with Clinical Design System guidelines.</p>
        <p className="mt-1 text-[10px] text-slate-350">All demonstration parameters are mock data simulated on local instance.</p>
      </footer>

    </div>
  );
}
