import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileText, 
  ArrowRight, 
  ArrowLeft, 
  ChevronRight, 
  CheckCircle2, 
  Star, 
  Sparkles, 
  Rocket, 
  Zap, 
  Compass, 
  BookOpen, 
  CheckSquare, 
  Calendar,
  Briefcase,
  AlertCircle,
  Trophy,
  MessageSquare,
  Mic,
  MicOff,
  Volume2
} from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
// @ts-ignore
import * as mammoth from 'mammoth';

// --- Constants & Types ---
const LS_KEY = 'skillradar_progress';

type Role = {
  role_name: string;
  why_it_fits: string;
  fit_score: number;
};

type GlobalAnalysis = {
  analytical_thinking: number;
  hidden_technical_strength: number;
  confidence_level: number;
  learning_consistency: number;
  public_visibility: number;
  communication_confidence: number;
  summary_insights: string[];
  overall_verdict: string;
};

type RealityCheck = {
  role: string;
  score: number;
  verdict: string;
};

type HeatmapItem = {
  category: string;
  probability: number;
};

type SkillGap = {
  current_skills: string[];
  missing_skills: string[];
  overall_fit_score: number;
  one_line_verdict: string;
  reality_check_scores: RealityCheck[];
  placement_heatmap: HeatmapItem[];
  heatmap_insight: string;
};

type DayTask = {
  day: number;
  task: string;
  resource_url: string;
  resource_label: string;
};

type Week = {
  week_number: number;
  focus_area: string;
  days: DayTask[];
};

type Roadmap = {
  weeks: Week[];
};

type Scenario = {
  scenario_id: number;
  scenario: string;
  question: string;
};

type FeedbackItem = {
  scenario_id: number;
  what_you_did_well: string;
  what_to_improve: string;
  mini_score: number;
};

type CommunicationAnalysis = {
  english_fluency: number;
  confidence: number;
  technical_clarity: number;
  vocabulary_usage: number;
  speaking_pace: string;
  professional_tone: number;
  filler_words_detected: string[];
  overall_communication_summary: string;
};

type GlobalFeedback = {
  feedback: FeedbackItem[];
  total_score: number;
  day_one_verdict: string;
  overall_tip: string;
  communication_analysis?: CommunicationAnalysis;
};

// --- AI Service ---
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// --- Doodles & Components ---

const DoodleFloat = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <motion.div
    className={className}
    animate={{ translateY: [0, -8, 0] }}
    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
  >
    {children}
  </motion.div>
);

const DoodleSpin = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <motion.div
    className={className}
    animate={{ rotate: 360 }}
    transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
  >
    {children}
  </motion.div>
);

const DoodlePulse = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <motion.div
    className={className}
    animate={{ scale: [1, 1.1, 1] }}
    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
  >
    {children}
  </motion.div>
);

const Squiggle = ({ className }: { className?: string }) => (
  <svg className={className} width="40" height="10" viewBox="0 0 40 10" fill="none">
    <path d="M1 5C5 1 10 9 15 5C20 1 25 9 30 5C35 1 39 5 39 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// --- Main App ---

export default function App() {
  const [currentScreen, setCurrentScreen] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // App Data State
  const [resumeText, setResumeText] = useState('');
  const [resumeFile, setResumeFile] = useState<{ name: string; data: string; mimeType: string } | null>(null);
  const [globalAnalysis, setGlobalAnalysis] = useState<GlobalAnalysis | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [chosenRole, setChosenRole] = useState('');
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentScenarioIdx, setCurrentScenarioIdx] = useState(0);
  const [simulationFeedback, setSimulationFeedback] = useState<GlobalFeedback | null>(null);
  const [interviewMode, setInterviewMode] = useState<'text' | 'voice' | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);

  // Progress State
  const [progress, setProgress] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) setProgress(JSON.parse(saved));
  }, []);

  const saveProgress = (newProgress: Record<string, boolean>) => {
    setProgress(newProgress);
    localStorage.setItem(LS_KEY, JSON.stringify(newProgress));
  };

  const toggleTask = (weekIdx: number, dayIdx: number) => {
    const key = `${weekIdx}-${dayIdx}`;
    const next = { ...progress, [key]: !progress[key] };
    saveProgress(next);
  };

  const calculateOverallProgress = () => {
    if (!roadmap) return 0;
    const total = roadmap.weeks.length * 7;
    const completed = Object.values(progress).filter(Boolean).length;
    return Math.round((completed / total) * 100);
  };

  const goNext = () => setCurrentScreen(prev => prev + 1);
  const goBack = () => {
    if (currentScreen === 5 && !simulationFeedback && interviewMode) {
      setInterviewMode(null);
      return;
    }
    setCurrentScreen(prev => Math.max(0, prev - 1));
  };

  // --- Voice Capabilities ---
  const speakQuestion = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const startRecording = () => {
    // Cancel any ongoing speaking to avoid audio interference
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please try Chrome or Edge.");
      return;
    }

    // Stop existing instance if any
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      console.log("Speech recognition started");
      setIsRecording(true);
      setError('');
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setAnswers(prev => ({ 
          ...prev, 
          [scenarios[currentScenarioIdx].scenario_id]: (prev[scenarios[currentScenarioIdx].scenario_id] || '') + ' ' + finalTranscript 
        }));
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech Recognition Error:", event.error);
      setIsRecording(false);
      if (event.error === 'not-allowed') {
        setError("Microphone access was denied. Please allow microphone permissions in your browser.");
      } else {
        setError(`Speech error: ${event.error}. Please try again.`);
      }
    };

    recognition.onend = () => {
      console.log("Speech recognition ended");
      setIsRecording(false);
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      console.error("Failed to start recognition:", err);
      setError("Could not start speech recognition. Try refreshing.");
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  };

  // Helper to call AI with optional file data
  const callAIWithFile = async (prompt: string, fileData?: { data: string; mimeType: string }) => {
    try {
      const contents: any[] = [{ role: 'user', parts: [{ text: prompt }] }];
      if (fileData && fileData.data) {
        contents[0].parts.push({
          inlineData: {
            data: fileData.data,
            mimeType: fileData.mimeType
          }
        });
      }

      console.log("Calling Gemini with prompt:", prompt.substring(0, 100) + "...");
      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash", 
        contents: contents
      });

      console.log("Gemini result:", result);

      const text = result.text;
      if (!text) {
        if (result.candidates?.[0]?.finishReason) {
           throw new Error(`AI stopped early: ${result.candidates[0].finishReason}`);
        }
        throw new Error("No response from AI");
      }
      
      const cleanJson = text.replace(/```json|```/g, '').trim();
      try {
        return JSON.parse(cleanJson);
      } catch (parseError) {
        console.error("JSON Parse Error. Raw text:", text);
        throw new Error("Failed to parse AI response. Please try again.");
      }
    } catch (error: any) {
      console.error("AI Error:", error);
      // Extract specific error message if possible
      const msg = error.message || String(error);
      throw new Error(`AI Service Error: ${msg}`);
    }
  };

  // AI Actions
  const handleAnalyzeResume = async () => {
    if (!resumeText.trim() && !resumeFile) {
      setError("Please provide your resume via file upload or paste.");
      return;
    }
    setLoading(true);
    setError('');
    try {
      const prompt = `You are a career counselor for Indian college students.
Analyze this resume ${resumeFile ? '(provided as a file)' : '(provided as text)'}.
1. Suggest exactly 3 job roles. For each, return: role_name, why_it_fits (1 sentence), fit_score (0-100).
2. Perform a "Silent Student Detector" analysis (detecting technically strong but underexposed students). Return:
   - analytical_thinking, hidden_technical_strength, confidence_level, learning_consistency, public_visibility, communication_confidence (all numbers 0-100).
   - summary_insights (exactly 4 short string insights starting with ✔ or ⚠ symbols).
   - overall_verdict (one summary sentence).
Respond ONLY in raw JSON. No markdown. No extra text.
Format: {"roles":[{"role_name":"","why_it_fits":"","fit_score":0}], "globalAnalysis": {"analytical_thinking":0, "hidden_technical_strength":0, "confidence_level":0, "learning_consistency":0, "public_visibility":0, "communication_confidence":0, "summary_insights":[""], "overall_verdict":""}}
${resumeText ? `Resume Text: ${resumeText}` : ''}`;
      
      const data = await callAIWithFile(prompt, resumeFile ? { data: resumeFile.data, mimeType: resumeFile.mimeType } : undefined);
      setRoles(data.roles);
      setGlobalAnalysis(data.globalAnalysis);
      goNext();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRole = async (roleName: string) => {
    setChosenRole(roleName);
    setLoading(true);
    setError('');
    try {
      const prompt = `You are a technical career coach.
Resume: ${resumeFile ? '(Analyze the attached file)' : resumeText}
Target role: ${roleName}
1. Return current_skills, missing_skills, overall_fit_score, one_line_verdict.
2. Reality Check: Provide exactly 3 reality_check_scores (role, score, verdict) for other related roles.
3. Placement Probability Heatmap: Provide probabilities for categories: "Service-based Companies", "Startups", "Product-based Companies".
4. heatmap_insight: one improvement tip.
Respond ONLY in raw JSON. No markdown. No extra text.
Format: {"current_skills":[],"missing_skills":[],"overall_fit_score":0,"one_line_verdict":"","reality_check_scores":[{"role":"","score":0,"verdict":""}],"placement_heatmap":[{"category":"","probability":0}],"heatmap_insight":""}`;
      
      const data = await callAIWithFile(prompt, resumeFile ? { data: resumeFile.data, mimeType: resumeFile.mimeType } : undefined);
      setSkillGap(data);
      goNext();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBuildRoadmap = async () => {
    setLoading(true);
    setError('');
    try {
      const missingSkillsStr = skillGap?.missing_skills.join(', ') || '';
      const prompt = `You are a structured learning coach for Indian students.
Target role: ${chosenRole}
Missing skills: ${missingSkillsStr}
Create a 30 day roadmap in 4 weeks.
Each week has 7 days. For each day provide:
- task: a short task description (max 10 words)
- resource_url: a real, specific, working URL for exactly what to study that day. Use specific YouTube videos, specific freeCodeCamp lessons, specific MDN pages, specific Coursera lessons, or specific articles — not just homepage links.
- resource_label: a short label for the link (e.g. 'Watch: Intro to Figma – YouTube')
Also provide week_number and focus_area per week.
Respond ONLY in raw JSON. No markdown. No extra text.
Format: {"weeks":[{"week_number":1,"focus_area":"","days":[{"day":1,"task":"","resource_url":"","resource_label":""}]}]}`;
      
      const data = await callAIWithFile(prompt);
      setRoadmap(data);
      goNext();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartSimulation = async () => {
    setLoading(true);
    setError('');
    try {
      const prompt = `Generate exactly 4 realistic, distinct workplace scenarios for a ${chosenRole} in India.
Each scenario should test a different skill or situation relevant to the role.
Make them practical, specific, and India-relevant.
For each scenario return: scenario_id (1 to 4), scenario (2-3 sentences describing the situation), question (a clear 'What would you do?' style question).
Respond ONLY in raw JSON. No markdown. No extra text.
Format: {"scenarios":[{"scenario_id":1,"scenario":"","question":""}]}`;
      
      const data = await callAIWithFile(prompt);
      setScenarios(data.scenarios);
      setCurrentScenarioIdx(0);
      setAnswers({});
      setSimulationFeedback(null);
      setCurrentScreen(5);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitSimulation = async () => {
    setLoading(true);
    setError('');
    try {
      let scenarioAnswersText = "";
      scenarios.forEach(s => {
        scenarioAnswersText += `Scenario: ${s.scenario} | Student Answer: ${answers[s.scenario_id] || "No answer provided."}\n`;
      });

      const prompt = `You are a senior hiring manager for ${chosenRole}.
Evaluate the following responses to 4 workplace scenarios.
${interviewMode === 'voice' ? 'Note: These answers were transcribed from voice, so also evaluate communication quality.' : ''}
${scenarioAnswersText}

1. For each scenario return: scenario_id, what_you_did_well (1 sentence), what_to_improve (1 sentence), mini_score (0 or 1).
2. Return an overall: total_score (sum out of 4), day_one_verdict, overall_tip.
${interviewMode === 'voice' ? `3. Communication Analysis (Return technical/HR feedback): 
   - english_fluency, confidence, technical_clarity, vocabulary_usage, professional_tone (all numbers 0-100)
   - speaking_pace (string, e.g. "Excellent", "Too fast", "Moderate")
   - filler_words_detected (array of strings)
   - overall_communication_summary (one summary paragraph)` : ''}

Respond ONLY in raw JSON. No markdown. No extra text.
Format: {"feedback":[{"scenario_id":1,"what_you_did_well":"","what_to_improve":"","mini_score":0}],"total_score":0,"day_one_verdict":"","overall_tip":"" ${interviewMode === 'voice' ? ', "communication_analysis": {"english_fluency":0, "confidence":0, "technical_clarity":0, "vocabulary_usage":0, "speaking_pace":"", "professional_tone":0, "filler_words_detected":[], "overall_communication_summary":""}' : ''}}`;
      
      const data = await callAIWithFile(prompt);
      setSimulationFeedback(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- Screens ---

  // Header Component (shared by all screens except 0)
  const Header = () => (
    <div className="flex items-center justify-between p-6 max-w-5xl mx-auto w-full">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
          <Compass className="text-white w-5 h-5" />
        </div>
        <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">SkillRadar</h1>
      </div>
      <button 
        onClick={goBack}
        className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition-colors font-medium text-sm"
      >
        <ArrowLeft size={16} /> Back
      </button>
    </div>
  );

  const screenVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
    transition: { duration: 0.4, ease: "easeOut" }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-stone-900 font-sans selection:bg-purple-100">
      <AnimatePresence mode="wait">
        
        {/* Screen 0: Splash */}
        {currentScreen === 0 && (
          <motion.div 
            key="screen0"
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative h-screen flex flex-col items-center justify-center text-center overflow-hidden"
          >
            {/* Background Orbs */}
            <div className="absolute inset-0 pointer-events-none">
              <motion.div 
                animate={{ x: [0, 50, 0], y: [0, 80, 0] }}
                transition={{ duration: 15, repeat: Infinity }}
                className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-100 rounded-full blur-3xl opacity-60"
              />
              <motion.div 
                animate={{ x: [0, -60, 0], y: [0, 40, 0] }}
                transition={{ duration: 12, repeat: Infinity }}
                className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-orange-100 rounded-full blur-3xl opacity-50"
              />
              <motion.div 
                animate={{ x: [0, 30, 0], y: [0, -90, 0] }}
                transition={{ duration: 18, repeat: Infinity }}
                className="absolute top-1/2 right-1/3 w-64 h-64 bg-emerald-100 rounded-full blur-3xl opacity-40"
              />
            </div>

            {/* Doodles */}
            <DoodleFloat className="absolute top-20 left-[15%] text-purple-300">
              <Star size={40} fill="currentColor" />
            </DoodleFloat>
            <DoodleSpin className="absolute bottom-40 right-[15%] text-pink-200">
              <Sparkles size={32} />
            </DoodleSpin>
            <DoodleFloat className="absolute top-1/3 right-[10%] text-emerald-200">
              <Rocket size={48} className="-rotate-45" />
            </DoodleFloat>
            <DoodlePulse className="absolute bottom-1/4 left-[10%] text-orange-200">
              <Zap size={32} />
            </DoodlePulse>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="z-10 px-6"
            >
              <h1 className="text-7xl md:text-8xl font-extrabold tracking-tighter mb-4 text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 animate-shimmer">
                SkillRadar
              </h1>
              <p className="text-xl md:text-2xl font-light text-stone-500 mb-6 font-mono">
                Your career clarity starts here.
              </p>
              <p className="max-w-md mx-auto text-stone-400 mb-10 leading-relaxed">
                Built for Indian college students. Powered by AI.<br />Find the role you were made for.
              </p>
              <button 
                onClick={goNext}
                className="group relative inline-flex items-center gap-3 px-10 py-5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-bold text-lg shadow-[0_10px_40px_-10px_rgba(168,85,247,0.5)] hover:shadow-[0_15px_50px_-10px_rgba(168,85,247,0.6)] transition-all hover:-translate-y-1 active:scale-95"
              >
                Get Started <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* Screen 1: Resume Input */}
        {currentScreen === 1 && (
          <motion.div 
            key="screen1" 
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="pb-20"
          >
            <Header />
            <div className="max-w-4xl mx-auto px-6 mt-8">
              <div className="mb-12">
                <h2 className="text-4xl font-bold mb-2">Resume Input</h2>
                <p className="text-stone-500">Discover what you should become</p>
                <Squiggle className="text-purple-300 mt-2" />
              </div>

              <div className="bg-white rounded-[32px] p-8 shadow-sm border border-stone-100">
                <div className="flex gap-4 mb-8 p-1 bg-stone-100 rounded-2xl w-fit">
                  <button 
                    onClick={() => {}} 
                    className="px-6 py-2 rounded-xl bg-white shadow-sm font-semibold text-stone-800"
                  >
                    Resume Analysis
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-8 mb-8">
                  <div className="relative group">
                    <label className="flex flex-col items-center justify-center w-full h-80 border-2 border-dashed border-stone-200 rounded-[32px] bg-stone-50/50 hover:bg-stone-50 hover:border-purple-300 transition-all cursor-pointer">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6 px-4 text-center">
                        <DoodleFloat className="mb-4 text-purple-400">
                           <Upload size={40} />
                        </DoodleFloat>
                        <p className="mb-2 text-sm text-stone-800 font-bold">Drop your resume here</p>
                        <p className="text-xs text-stone-500">or click to browse</p>
                        <p className="mt-4 text-[10px] text-stone-400 font-mono">PDF, DOCX, TXT (Text extraction only)</p>
                      </div>
                      {resumeFile && (
                        <div className="absolute inset-0 bg-stone-900/10 backdrop-blur-sm rounded-[32px] flex items-center justify-center pointer-events-none">
                          <div className="bg-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-bounce">
                             <CheckCircle2 size={16} className="text-emerald-500" />
                             <span className="text-xs font-bold text-stone-800">{resumeFile.name} ready!</span>
                          </div>
                        </div>
                      )}
                      <input 
                        type="file" 
                        className="hidden" 
                        accept=".pdf,.docx,.txt"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                             const supportedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png', 'text/plain'];
                             const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
                             const isText = file.type === 'text/plain' || file.name.endsWith('.txt');

                             if (isPdf) {
                                const reader = new FileReader();
                                reader.onload = (ev) => {
                                   const base64 = (ev.target?.result as string).split(',')[1];
                                   setResumeFile({
                                      name: file.name,
                                      data: base64,
                                      mimeType: 'application/pdf'
                                   });
                                   setResumeText(`PDF Uploaded: ${file.name}`);
                                   setError('');
                                };
                                reader.readAsDataURL(file);
                             } else if (file.name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
                                // Extract text from DOCX
                                const reader = new FileReader();
                                reader.onload = async (ev) => {
                                   try {
                                      const arrayBuffer = ev.target?.result as ArrayBuffer;
                                      const result = await mammoth.extractRawText({ arrayBuffer });
                                      setResumeText(result.value);
                                      setResumeFile({
                                         name: file.name,
                                         data: "", // We don't need to send the binary as Gemini can't read it, text is already in resumeText
                                         mimeType: "text/plain"
                                      });
                                      setError('');
                                   } catch (err) {
                                      console.error("DOCX extraction error:", err);
                                      setError("Couldn't read the DOCX file. Please copy-paste the text instead.");
                                   }
                                };
                                reader.readAsArrayBuffer(file);
                             } else if (isText) {
                                const reader = new FileReader();
                                reader.onload = (ev) => {
                                   setResumeText(ev.target?.result as string);
                                   setResumeFile(null); // Clear file part, use text
                                   setError('');
                                };
                                reader.readAsText(file);
                             } else {
                                // DOCX or other unsupported binary formats
                                setResumeFile(null);
                                setResumeText("");
                                setError("DOCX files can't be read directly. Please open your resume, copy the text, and paste it into the box instead!");
                             }
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="relative">
                    <textarea 
                      value={resumeText}
                      onChange={(e) => {
                        setResumeText(e.target.value);
                        if (resumeFile) setResumeFile(null); // Clear file if they start typing
                      }}
                      placeholder="Or paste your resume content here..."
                      className="w-full h-80 p-6 bg-stone-50 rounded-[32px] border border-stone-100 focus:border-purple-400 focus:outline-none transition-all font-mono text-sm leading-relaxed"
                    />
                    <DoodlePulse className="absolute -bottom-4 -right-4 text-orange-200">
                      <Sparkles />
                    </DoodlePulse>
                  </div>
                </div>

                <div className="mt-10">
                  <button 
                    disabled={loading}
                    onClick={handleAnalyzeResume}
                    className="w-full py-5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-bold text-lg flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all"
                  >
                    {loading ? (
                      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                    ) : (
                      <>Analyze My Resume <Briefcase size={20} /></>
                    )}
                  </button>
                  {error && <p className="text-rose-500 text-center mt-4 text-sm font-medium flex items-center justify-center gap-1"><AlertCircle size={14} /> {error}</p>}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Screen 2: Role Suggestions */}
        {currentScreen === 2 && (
          <motion.div 
            key="screen2" 
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="pb-20"
          >
            <Header />
            <div className="max-w-5xl mx-auto px-6 mt-8">
              <div className="flex justify-between items-end mb-12">
                <div>
                  <h2 className="text-4xl font-bold mb-2">Recommended Roles</h2>
                  <p className="text-stone-500">Based on your unique profile</p>
                </div>
                <DoodleFloat className="text-emerald-300">
                  <Compass size={40} />
                </DoodleFloat>
              </div>

              {globalAnalysis && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-12 bg-white rounded-[40px] p-8 shadow-sm border border-stone-100 overflow-hidden relative"
                >
                  <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Sparkles size={120} />
                  </div>
                  <div className="flex flex-col md:flex-row gap-10 items-center">
                    <div className="shrink-0 text-center">
                      <div className="w-24 h-24 bg-purple-50 rounded-full flex items-center justify-center text-purple-600 mb-4 mx-auto">
                        <Sparkles size={40} />
                      </div>
                      <h3 className="font-bold text-lg">Potential Insights</h3>
                      <p className="text-xs text-stone-400 font-mono">Silent Student Detector</p>
                    </div>
                    
                    <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-6">
                      {[
                        { label: 'Analytical Thinking', val: globalAnalysis.analytical_thinking },
                        { label: 'Technical Strength', val: globalAnalysis.hidden_technical_strength },
                        { label: 'Confidence Level', val: globalAnalysis.confidence_level },
                        { label: 'Learning Consistency', val: globalAnalysis.learning_consistency },
                        { label: 'Public Visibility', val: globalAnalysis.public_visibility },
                        { label: 'Communication', val: globalAnalysis.communication_confidence },
                      ].map((stat, idx) => (
                        <div key={idx}>
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">
                            <span>{stat.label}</span>
                            <span>{stat.val}%</span>
                          </div>
                          <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                             <motion.div 
                               initial={{ width: 0 }}
                               animate={{ width: `${stat.val}%` }}
                               transition={{ duration: 1, delay: 0.5 + idx * 0.1 }}
                               className="h-full bg-purple-400"
                             />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="w-full md:w-64 bg-stone-50 p-6 rounded-3xl border border-stone-100">
                      <div className="space-y-2 mb-4">
                        {globalAnalysis.summary_insights.map((insight, i) => (
                          <p key={i} className="text-xs font-medium text-stone-600 flex gap-2">
                             {insight}
                          </p>
                        ))}
                      </div>
                      <p className="text-xs italic text-purple-600 font-bold leading-tight border-t border-stone-200 pt-3">
                         "{globalAnalysis.overall_verdict}"
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="grid md:grid-cols-3 gap-6">
                {roles.map((role, i) => (
                  <motion.div 
                    key={role.role_name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="group bg-white p-8 rounded-[32px] shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all border border-stone-50"
                  >
                    <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center mb-6 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                      <Briefcase size={24} />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{role.role_name}</h3>
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-2 flex-1 bg-stone-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${role.fit_score}%` }}
                          transition={{ duration: 1, delay: 0.5 }}
                          className="h-full bg-gradient-to-r from-emerald-400 to-sky-400"
                        />
                      </div>
                      <span className="text-sm font-bold text-emerald-600">{role.fit_score}%</span>
                    </div>
                    <p className="text-stone-500 text-sm leading-relaxed mb-6 h-12 overflow-hidden italic">
                      "{role.why_it_fits}"
                    </p>
                    <button 
                      disabled={loading}
                      onClick={() => handleSelectRole(role.role_name)}
                      className="w-full py-4 rounded-2xl bg-stone-100 hover:bg-stone-900 hover:text-white font-bold transition-all flex items-center justify-center gap-2"
                    >
                      Choose This Role <ChevronRight size={18} />
                    </button>
                  </motion.div>
                ))}
              </div>

              <div className="mt-12 p-8 bg-purple-50 rounded-[32px] border border-purple-100 text-center">
                <h3 className="font-bold text-lg mb-4">Not feeling these?</h3>
                <div className="flex flex-col md:flex-row gap-4 max-w-lg mx-auto">
                  <input 
                    type="text" 
                    placeholder="Type your dream role..."
                    className="flex-1 bg-white px-6 py-4 rounded-full border border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-400"
                    onChange={(e) => setChosenRole(e.target.value)}
                  />
                  <button 
                    disabled={loading || !chosenRole}
                    onClick={() => handleSelectRole(chosenRole)}
                    className="px-8 py-4 bg-stone-900 text-white rounded-full font-bold hover:bg-black transition-all"
                  >
                    Use Custom Role
                  </button>
                </div>
              </div>
            </div>
            {loading && (
               <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
                 <DoodleSpin><Sparkles size={40} className="text-purple-500 mb-4" /></DoodleSpin>
                 <p className="font-bold text-stone-600">SkillRadar is mapping your path...</p>
               </div>
            )}
          </motion.div>
        )}

        {/* Screen 3: Skill Gap Analysis */}
        {currentScreen === 3 && skillGap && (
          <motion.div 
            key="screen3" 
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="pb-20"
          >
            <Header />
            <div className="max-w-4xl mx-auto px-6 mt-8">
              <div className="text-center mb-16">
                <h2 className="text-4xl font-bold mb-4">Analysis for {chosenRole}</h2>
                <div className="inline-flex items-center gap-3 px-6 py-3 bg-white rounded-full shadow-sm border border-stone-100">
                  <div className="relative w-12 h-12 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="24" cy="24" r="20" fill="transparent" stroke="#f5f5f4" strokeWidth="4" />
                      <motion.circle 
                        cx="24" cy="24" r="20" fill="transparent" stroke="#10b981" strokeWidth="4" 
                        strokeDasharray="125.66"
                        initial={{ strokeDashoffset: 125.66 }}
                        animate={{ strokeDashoffset: 125.66 * (1 - skillGap.overall_fit_score / 100) }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-xs font-bold">{skillGap.overall_fit_score}%</span>
                  </div>
                  <div className="text-left">
                    <p className="text-xs uppercase tracking-widest text-stone-400 font-bold">Overall Match</p>
                    <p className="font-bold text-emerald-600">{skillGap.overall_fit_score >= 70 ? 'High Potential' : skillGap.overall_fit_score >= 40 ? 'Good Start' : 'Long Road Ahead'}</p>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8 mb-12">
                <div className="bg-white p-8 rounded-[32px] shadow-sm relative overflow-hidden">
                  <div className="absolute top-4 right-4 opacity-10"><CheckCircle2 size={60} /></div>
                  <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    Current Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skillGap.current_skills.map(skill => (
                      <span key={skill} className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-medium border border-emerald-100 flex items-center gap-1">
                        <CheckCircle2 size={12} /> {skill}
                      </span>
                    ))}
                    {skillGap.current_skills.length === 0 && <p className="text-stone-400 text-sm">No direct skill matches found.</p>}
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[32px] shadow-sm relative overflow-hidden">
                  <div className="absolute top-4 right-4 opacity-10"><Zap size={60} /></div>
                  <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Skills to Acquire
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skillGap.missing_skills.map(skill => (
                      <span key={skill} className="px-4 py-2 bg-rose-50 text-rose-700 rounded-xl text-sm font-medium border border-rose-100 flex items-center gap-1">
                        <Zap size={12} fill="currentColor" /> {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8 mb-8">
                <div className="bg-white p-8 rounded-[32px] shadow-sm relative overflow-hidden">
                   <h3 className="font-bold text-lg mb-6 flex items-center gap-2 text-stone-800">
                      <Rocket size={18} className="text-purple-500" /> Reality Check Score
                   </h3>
                   <div className="space-y-6">
                      {skillGap.reality_check_scores.map((check, i) => (
                        <div key={i}>
                           <div className="flex justify-between items-end mb-2">
                             <p className="font-bold text-stone-600">{check.role}</p>
                             <p className="text-sm font-black text-purple-600">{check.score}%</p>
                           </div>
                           <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                             <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${check.score}%` }}
                                className="h-full bg-purple-500"
                             />
                           </div>
                           <p className="mt-2 text-xs text-stone-400 italic">"{check.verdict}"</p>
                        </div>
                      ))}
                   </div>
                </div>

                <div className="bg-white p-8 rounded-[32px] shadow-sm relative overflow-hidden">
                   <h3 className="font-bold text-lg mb-6 flex items-center gap-2 text-stone-800">
                      <Compass size={18} className="text-rose-500" /> Placement Probability
                   </h3>
                   <div className="space-y-5">
                      {skillGap.placement_heatmap.map((item, i) => (
                        <div key={i} className="flex items-center gap-4">
                           <div className="flex-1">
                              <p className="text-sm font-bold text-stone-600 mb-1">{item.category}</p>
                              <div className="h-4 bg-stone-100 rounded-lg overflow-hidden flex">
                                 <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${item.probability}%` }}
                                    className={`h-full ${item.probability > 70 ? 'bg-emerald-400' : item.probability > 40 ? 'bg-orange-400' : 'bg-rose-400'}`}
                                 />
                              </div>
                           </div>
                           <span className={`text-sm font-black w-10 text-right ${item.probability > 70 ? 'text-emerald-600' : item.probability > 40 ? 'text-orange-600' : 'text-rose-600'}`}>
                             {item.probability}%
                           </span>
                        </div>
                      ))}
                   </div>
                   <div className="mt-6 p-4 bg-stone-50 rounded-2xl border border-stone-100">
                      <p className="text-xs font-medium text-stone-500 flex gap-2">
                         <Sparkles size={14} className="text-purple-400 shrink-0" />
                         {skillGap.heatmap_insight}
                      </p>
                   </div>
                </div>
              </div>

              <div className="bg-stone-900 text-white p-10 rounded-[40px] text-center relative overflow-hidden">
                <DoodleFloat className="absolute top-4 left-4 text-white/10">
                  <Star fill="currentColor" />
                </DoodleFloat>
                <h4 className="text-stone-400 uppercase tracking-widest text-xs font-bold mb-4 font-mono">Expert Verdict</h4>
                <p className="text-2xl font-bold mb-8 italic">"{skillGap.one_line_verdict}"</p>
                <button 
                  onClick={handleBuildRoadmap}
                  disabled={loading}
                  className="px-12 py-5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full font-bold text-lg hover:scale-105 transition-all shadow-[0_10px_30px_-5px_rgba(168,85,247,0.4)]"
                >
                  {loading ? 'Building Your Roadmap...' : 'Build My Roadmap →'}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Screen 4: Roadmap + Tracker */}
        {currentScreen === 4 && roadmap && (
          <motion.div 
            key="screen4" 
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="pb-32"
          >
            <Header />
            
            <div className="sticky top-0 z-30 bg-[#faf8f5]/80 backdrop-blur-md pb-4">
              <div className="max-w-5xl mx-auto px-6">
                <div className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100 flex items-center gap-6">
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-stone-500 font-mono">PROGRESS: {calculateOverallProgress()}%</span>
                      <span className="text-xs font-bold text-purple-600 font-mono">TARGET: {chosenRole}</span>
                    </div>
                    <div className="h-3 bg-stone-100 rounded-full overflow-hidden">
                      <motion.div 
                        animate={{ width: `${calculateOverallProgress()}%` }}
                        className="h-full bg-gradient-to-r from-emerald-400 to-sky-400"
                      />
                    </div>
                  </div>
                  {calculateOverallProgress() === 100 && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="px-4 py-2 bg-emerald-500 text-white rounded-full text-xs font-bold">
                      READY!
                    </motion.div>
                  )}
                </div>
              </div>
            </div>

            <div className="max-w-5xl mx-auto px-6 mt-12">
              <div className="mb-12">
                <h2 className="text-4xl font-bold mb-2">Your 30-Day Ascent</h2>
                <p className="text-stone-500 italic">One day at a time, closer to your career.</p>
              </div>

              {calculateOverallProgress() === 100 && (
                <motion.div 
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-12 p-10 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-[40px] text-white text-center shadow-xl relative overflow-hidden"
                >
                  <DoodleSpin className="absolute -top-10 -left-10 text-white/20"><Sparkles size={120} /></DoodleSpin>
                  <Trophy size={64} className="mx-auto mb-6 text-yellow-300" />
                  <h3 className="text-3xl font-extrabold mb-4">Roadmap Complete! 🎉</h3>
                  <p className="text-lg opacity-90 max-w-xl mx-auto mb-8 font-medium">
                    You've put in the work. You've gathered the skills. You're ready to experience a day in the life.
                  </p>
                  <button 
                    onClick={handleStartSimulation}
                    className="px-10 py-5 bg-white text-stone-900 rounded-full font-bold text-lg hover:scale-105 transition-all shadow-lg"
                  >
                    Launch Simulation →
                  </button>
                </motion.div>
              )}

              <div className="grid gap-12">
                {roadmap.weeks.map((week, wIdx) => (
                  <div key={wIdx} className="bg-white p-8 md:p-10 rounded-[40px] shadow-sm border border-stone-50 relative">
                    <div className="absolute -top-4 -left-4 w-12 h-12 bg-stone-900 text-white rounded-2xl flex items-center justify-center font-bold text-xl rotate-[-10deg]">
                      {wIdx + 1}
                    </div>
                    <div className="mb-10 pl-6">
                      <p className="text-xs font-bold text-purple-500 uppercase tracking-widest mb-1 font-mono">Week {wIdx + 1}</p>
                      <h3 className="text-3xl font-bold">{week.focus_area}</h3>
                    </div>

                    <div className="grid gap-4">
                      {week.days.map((day, dIdx) => {
                        const isDone = progress[`${wIdx}-${dIdx}`];
                        return (
                          <div 
                            key={dIdx} 
                            className={`group flex flex-col md:flex-row md:items-center gap-4 p-5 rounded-2xl border transition-all ${isDone ? 'bg-emerald-50/30 border-emerald-100 opacity-70' : 'bg-stone-50/50 border-stone-100 hover:bg-stone-50'}`}
                          >
                            <button 
                              onClick={() => toggleTask(wIdx, dIdx)}
                              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isDone ? 'bg-emerald-500 text-white' : 'bg-white border-2 border-stone-200 text-transparent hover:border-purple-400'}`}
                            >
                              <CheckCircle2 size={24} />
                            </button>
                            
                            <div className="flex-1">
                              <p className={`font-bold text-xs font-mono mb-1 ${isDone ? 'text-emerald-600' : 'text-stone-400'}`}>DAY {day.day}</p>
                              <p className={`text-lg font-semibold leading-tight ${isDone ? 'line-through text-stone-400' : 'text-stone-800'}`}>{day.task}</p>
                            </div>

                            <a 
                              href={day.resource_url} 
                              target="_blank" 
                              rel="noreferrer"
                              className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-bold transition-all shadow-sm ${isDone ? 'bg-stone-100 text-stone-500 opacity-50' : 'bg-white text-purple-600 hover:bg-purple-600 hover:text-white'}`}
                            >
                              <BookOpen size={16} /> {day.resource_label}
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Floating Simulation Button */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="fixed bottom-10 left-0 right-0 z-40 flex justify-center pointer-events-none"
            >
              <button 
                onClick={handleStartSimulation}
                className="pointer-events-auto px-8 py-5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-bold shadow-[0_15px_40px_-5px_rgba(168,85,247,0.5)] flex items-center gap-3 hover:-translate-y-2 transition-all group"
              >
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center group-hover:rotate-12 transition-transform">
                  <Rocket size={18} />
                </div>
                Reality Test: Day as {chosenRole}
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* Screen 5: Simulation */}
        {currentScreen === 5 && scenarios.length > 0 && (
          <motion.div 
            key="screen5" 
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="pb-32"
          >
            <Header />
            <div className="max-w-4xl mx-auto px-6 mt-8">
              {!interviewMode ? (
                <div className="text-center">
                  <div className="mb-12">
                    <p className="text-xs font-bold text-stone-400 uppercase tracking-widest font-mono mb-2">CHOOSE MODE</p>
                    <h2 className="text-4xl font-bold">Interview Mode</h2>
                    <p className="mt-4 text-stone-500 max-w-xl mx-auto">Select how you want to experience your first day simulation.</p>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
                    <button 
                      onClick={() => setInterviewMode('text')}
                      className="group p-8 bg-white rounded-[40px] shadow-sm border border-stone-100 hover:shadow-xl hover:-translate-y-1 transition-all text-left"
                    >
                      <div className="w-14 h-14 bg-stone-100 rounded-2xl flex items-center justify-center mb-6 text-stone-800 group-hover:bg-stone-900 group-hover:text-white transition-all">
                        <FileText size={28} />
                      </div>
                      <h3 className="text-xl font-bold mb-2">Text Interview</h3>
                      <p className="text-stone-500 text-sm leading-relaxed">Respond to workplace situations via text. Best for quiet environments.</p>
                    </button>
                    
                    <button 
                      onClick={() => setInterviewMode('voice')}
                      className="group p-8 bg-white rounded-[40px] shadow-sm border border-stone-100 hover:shadow-xl hover:-translate-y-1 transition-all text-left"
                    >
                      <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center mb-6 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-all">
                        <Mic size={28} />
                      </div>
                      <h3 className="text-xl font-bold mb-2">Voice Interview</h3>
                      <p className="text-stone-500 text-sm leading-relaxed">Experience a realistic verbal interview. Tests communication & confidence.</p>
                    </button>
                  </div>
                </div>
              ) : !simulationFeedback ? (
                <>
                  <div className="text-center mb-16">
                    <p className="text-xs font-bold text-stone-400 uppercase tracking-widest font-mono mb-2">IMMERSIVE EXPERIENCE</p>
                    <h2 className="text-4xl font-bold">Your First Day as a {chosenRole}</h2>
                    <p className="mt-4 text-stone-500 max-w-xl mx-auto">Face 4 real workplace situations. Think fast. Respond like a pro.</p>
                  </div>

                  <div className="relative">
                    <div className="absolute -top-10 left-0 text-stone-400 flex items-center gap-2 font-mono text-xs font-bold">
                       SITUATION {currentScenarioIdx + 1} OF {scenarios.length}
                    </div>
                    
                    <motion.div 
                      key={currentScenarioIdx}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-[#f8f7f2] p-10 md:p-16 rounded-xl shadow-md border-b-2 border-stone-200 relative"
                    >
                      <div className="absolute top-8 right-8 border-2 border-stone-800/20 text-stone-800/30 px-4 py-2 font-black text-xl rotate-[15deg] select-none pointer-events-none uppercase">
                        Internal Memo
                      </div>
                      
                      <div className="mb-10">
                        <div className="flex gap-4 mb-4 font-mono text-sm border-b border-stone-200 pb-4">
                          <div className="text-stone-400 w-16">FROM:</div>
                          <div className="text-stone-800 font-bold uppercase">Senior Lead</div>
                        </div>
                        <div className="flex gap-4 mb-8 font-mono text-sm">
                          <div className="text-stone-400 w-16">RE:</div>
                          <div className="text-stone-800 font-bold uppercase">{scenarios[currentScenarioIdx].scenario.substring(0, 30)}...</div>
                        </div>
                      </div>

                      <p className="text-2xl font-serif leading-relaxed text-stone-900 mb-10">
                        "{scenarios[currentScenarioIdx].scenario}"
                      </p>

                      <div className="bg-white/50 p-6 rounded-2xl border-stone-200 border-t-2">
                        <div className="flex justify-between items-center mb-4">
                          <label className="block text-sm font-black uppercase text-stone-500">
                            {scenarios[currentScenarioIdx].question}
                          </label>
                          {interviewMode === 'voice' && (
                            <button 
                              onClick={() => speakQuestion(scenarios[currentScenarioIdx].question)}
                              className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-full transition-all ${isSpeaking ? 'bg-purple-600 text-white' : 'bg-white text-stone-600 hover:bg-stone-100'}`}
                            >
                              <Volume2 size={14} className={isSpeaking ? 'animate-pulse' : ''} />
                              {isSpeaking ? 'AI is speaking...' : 'Listen to Question'}
                            </button>
                          )}
                        </div>

                        {interviewMode === 'voice' ? (
                          <div className="space-y-6">
                            <div className="flex justify-center gap-4">
                              {!isRecording ? (
                                <button 
                                  onClick={startRecording}
                                  className="flex items-center gap-3 px-8 py-4 bg-purple-600 text-white rounded-full font-bold shadow-lg hover:bg-purple-700 transition-all scale-110"
                                >
                                  <Mic size={20} /> Start Speaking
                                </button>
                              ) : (
                                <button 
                                  onClick={stopRecording}
                                  className="flex items-center gap-3 px-8 py-4 bg-rose-600 text-white rounded-full font-bold shadow-lg hover:bg-rose-700 transition-all animate-pulse"
                                >
                                  <MicOff size={20} /> Stop Recording
                                </button>
                              )}
                            </div>
                            
                            <div className="w-full h-40 p-6 bg-white/80 rounded-xl border border-stone-100 italic text-stone-600 overflow-y-auto font-medium">
                              {answers[scenarios[currentScenarioIdx].scenario_id] ? (
                                <p>{answers[scenarios[currentScenarioIdx].scenario_id]}</p>
                              ) : (
                                <p className="text-stone-300">Your transcribed response will appear here as you speak...</p>
                              )}
                              {isRecording && (
                                <span className="inline-flex gap-1 items-center ml-1">
                                  <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                  <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                  <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"></span>
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <textarea 
                            key={`area-${currentScenarioIdx}`}
                            value={answers[scenarios[currentScenarioIdx].scenario_id] || ''}
                            onChange={(e) => setAnswers(prev => ({ ...prev, [scenarios[currentScenarioIdx].scenario_id]: e.target.value }))}
                            placeholder="Type your response here..."
                            className="w-full h-40 p-6 bg-white/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-800 transition-all font-medium text-lg leading-relaxed shadow-inner"
                          />
                        )}
                      </div>

                      <div className="mt-10 flex justify-end">
                        <button 
                          disabled={!answers[scenarios[currentScenarioIdx].scenario_id] || loading}
                          onClick={() => {
                            if (currentScenarioIdx < scenarios.length - 1) {
                              setCurrentScenarioIdx(prev => prev + 1);
                            } else {
                              handleSubmitSimulation();
                            }
                          }}
                          className="px-10 py-5 bg-stone-900 text-white rounded-full font-bold text-lg hover:bg-black transition-all flex items-center justify-center gap-3 disabled:opacity-30"
                        >
                          {currentScenarioIdx < scenarios.length - 1 ? 'Submit & Next →' : 'Submit & Final Results'}
                        </button>
                      </div>
                    </motion.div>
                  </div>
                </>
              ) : (
                <div className="max-w-4xl mx-auto">
                  <div className="text-center mb-16">
                     <DoodlePulse><Trophy className="mx-auto text-yellow-500 mb-4" size={64} /></DoodlePulse>
                     <h2 className="text-5xl font-black mb-4">Day One Review</h2>
                     <div className="inline-flex flex-col gap-2">
                         <div className="text-sm font-bold text-stone-400 uppercase tracking-[0.2em] font-mono">Simulated Score</div>
                         <div className="text-6xl font-black text-purple-600 font-mono">{simulationFeedback.total_score} <span className="text-2xl text-stone-300">/ 4</span></div>
                     </div>
                  </div>

                  {simulationFeedback.communication_analysis && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-16 bg-white rounded-[40px] p-10 shadow-sm border border-stone-100 overflow-hidden relative"
                    >
                      <div className="flex flex-col lg:flex-row gap-12">
                        <div className="lg:w-2/5">
                           <h3 className="text-2xl font-bold mb-2 flex items-center gap-2">
                             <Mic size={24} className="text-purple-600" /> 
                             AI Voice Analysis
                           </h3>
                           <p className="text-stone-500 text-sm mb-6">Expert evaluation of your verbal response quality and soft skills.</p>
                           
                           <div className="space-y-6">
                              {[
                                { label: 'Fluency', val: simulationFeedback.communication_analysis.english_fluency, color: 'bg-emerald-400' },
                                { label: 'Confidence', val: simulationFeedback.communication_analysis.confidence, color: 'bg-purple-400' },
                                { label: 'Clarity', val: simulationFeedback.communication_analysis.technical_clarity, color: 'bg-sky-400' },
                                { label: 'Vocabulary', val: simulationFeedback.communication_analysis.vocabulary_usage, color: 'bg-orange-400' },
                                { label: 'Tone', val: simulationFeedback.communication_analysis.professional_tone, color: 'bg-indigo-400' },
                              ].map((stat, i) => (
                                <div key={i}>
                                   <div className="flex justify-between text-[11px] font-bold uppercase text-stone-400 mb-1">
                                      <span>{stat.label}</span>
                                      <span>{stat.val}%</span>
                                   </div>
                                   <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                                      <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${stat.val}%` }}
                                        transition={{ duration: 1, delay: 0.2 + i * 0.1 }}
                                        className={`h-full ${stat.color}`}
                                      />
                                   </div>
                                </div>
                              ))}
                           </div>
                        </div>

                        <div className="lg:w-3/5 flex flex-col gap-6">
                           <div className="p-6 bg-stone-50 rounded-3xl border border-stone-100">
                             <div className="flex items-center gap-6 mb-6">
                                <div className="text-center p-3 bg-white rounded-2xl border border-stone-100 shadow-sm min-w-32">
                                   <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-1">Pace</p>
                                   <p className="text-lg font-black text-stone-800">{simulationFeedback.communication_analysis.speaking_pace}</p>
                                </div>
                                <div className="text-center p-3 bg-white rounded-2xl border border-stone-100 shadow-sm flex-1">
                                   <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-1">Filler Words Detected</p>
                                   <div className="flex flex-wrap gap-1 justify-center">
                                      {simulationFeedback.communication_analysis.filler_words_detected.map((word, k) => (
                                        <span key={k} className="px-2 py-0.5 bg-rose-50 text-rose-600 rounded-md text-[10px] font-bold border border-rose-100">
                                          "{word}"
                                        </span>
                                      ))}
                                      {simulationFeedback.communication_analysis.filler_words_detected.length === 0 && (
                                        <span className="text-emerald-500 font-bold text-xs">None detected!</span>
                                      )}
                                   </div>
                                </div>
                             </div>
                             
                             <div className="bg-white p-6 rounded-2xl border border-stone-100">
                                <p className="text-xs uppercase font-black text-purple-600 mb-2">Communication Summary</p>
                                <p className="text-stone-700 leading-relaxed font-medium">
                                   "{simulationFeedback.communication_analysis.overall_communication_summary}"
                                </p>
                             </div>
                           </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  <div className="grid gap-8 mb-16">
                    {simulationFeedback.feedback.map((f, idx) => (
                      <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        key={idx} 
                        className="bg-white p-8 rounded-[32px] shadow-sm border border-stone-100 flex gap-6"
                      >
                         <div className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center font-bold text-2xl ${f.mini_score === 1 ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                            {f.mini_score === 1 ? <CheckCircle2 /> : <AlertCircle />}
                         </div>
                         <div className="flex-1">
                            <h4 className="font-bold text-lg mb-3">Situation {idx + 1}</h4>
                            <div className="space-y-4">
                               <div className="bg-emerald-50/50 p-4 rounded-2xl">
                                  <p className="text-xs uppercase font-black text-emerald-600 mb-1">What you did well</p>
                                  <p className="text-emerald-800 font-medium leading-relaxed">{f.what_you_did_well}</p>
                               </div>
                               <div className="bg-orange-50/50 p-4 rounded-2xl">
                                  <p className="text-xs uppercase font-black text-orange-600 mb-1">What to improve</p>
                                  <p className="text-orange-800 font-medium leading-relaxed">{f.what_to_improve}</p>
                               </div>
                            </div>
                         </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="bg-stone-900 text-white p-12 rounded-[48px] text-center shadow-xl relative overflow-hidden">
                    <DoodleSpin className="absolute top-1/2 right-0 opacity-10 -translate-y-1/2"><Compass size={200} /></DoodleSpin>
                    <h3 className="text-stone-400 uppercase tracking-widest text-xs font-bold mb-6 font-mono">Final Career Verdict</h3>
                    <p className={`text-4xl font-extrabold mb-8 italic ${simulationFeedback.total_score >= 3 ? 'text-emerald-400' : 'text-orange-400'}`}>"{simulationFeedback.day_one_verdict}"</p>
                    <div className="max-w-2xl mx-auto mb-12 p-6 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-sm">
                       <p className="text-lg font-medium opacity-90 leading-relaxed">
                          <MessageSquare className="inline-block mr-2 text-sky-400" />
                          {simulationFeedback.overall_tip}
                       </p>
                    </div>
                    <button 
                      onClick={() => {
                        setCurrentScreen(2);
                        setInterviewMode(null);
                        setSimulationFeedback(null);
                        setAnswers({});
                        setCurrentScenarioIdx(0);
                      }}
                      className="px-12 py-5 bg-white text-stone-900 rounded-full font-bold text-lg hover:scale-105 transition-all shadow-lg"
                    >
                      Try a Different Role
                    </button>
                    {simulationFeedback.total_score >= 3 && (
                      <DoodleFloat className="absolute bottom-10 left-10 text-emerald-400 opacity-20">
                        <Sparkles size={100} />
                      </DoodleFloat>
                    )}
                  </div>
                </div>
              )}
            </div>
            {loading && (
               <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
                 <DoodleSpin><Sparkles size={40} className="text-purple-500 mb-4" /></DoodleSpin>
                 <p className="font-bold text-stone-600">Reviewing your performance...</p>
               </div>
            )}
          </motion.div>
        )}

      </AnimatePresence>
      
      {/* Footer Doodles for Screens except Splash */}
      {currentScreen !== 0 && (
         <div className="fixed bottom-4 left-4 z-0 opacity-20 pointer-events-none">
            <DoodleFloat><Squiggle className="text-purple-400" /></DoodleFloat>
         </div>
      )}
    </div>
  );
}
