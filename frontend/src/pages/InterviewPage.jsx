import { useState, useEffect, useRef } from 'react';
import { interviewAPI, resumeAPI } from '../services/api';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import { FiMic, FiSend, FiPlus, FiClock, FiStar, FiUser, FiCpu } from 'react-icons/fi';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Scientist', 'Machine Learning Engineer', 'DevOps Engineer', 'Product Manager', 'Data Analyst', 'iOS Developer', 'Android Developer', 'Cloud Architect'];

const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner', desc: 'Entry-level questions' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Mid-level challenge' },
  { value: 'advanced', label: 'Advanced', desc: 'Senior-level complexity' },
];

const FOCUS_AREAS = [
  { value: 'mixed', label: 'Mixed' },
  { value: 'technical', label: 'Technical' },
  { value: 'behavioral', label: 'Behavioral' },
  { value: 'system-design', label: 'System Design' },
];

const ScoreBar = ({ label, score, color }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-xs">
      <span className="text-gray-400">{label}</span>
      <span className="font-semibold" style={{ color }}>{score}/10</span>
    </div>
    <div className="progress-bar">
      <div className="progress-fill" style={{ width: `${score * 10}%`, background: color }} />
    </div>
  </div>
);

const TypingIndicator = () => (
  <div className="flex items-center gap-2 p-4">
    <div className="w-8 h-8 rounded-xl bg-primary-700/30 flex items-center justify-center flex-shrink-0">
      <FiCpu size={14} className="text-primary-400" />
    </div>
    <div className="chat-bubble-ai py-3 px-4">
      <div className="flex gap-1.5 items-center">
        <div className="typing-dot" />
        <div className="typing-dot" />
        <div className="typing-dot" />
        <span className="text-xs text-gray-500 ml-1">AI is thinking...</span>
      </div>
    </div>
  </div>
);

const ChatMessage = ({ message }) => {
  const isUser = message.role === 'user';
  const feedback = message.feedback;

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start mb-4`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-primary-700' : 'bg-dark-border'}`}>
        {isUser ? <FiUser size={14} className="text-white" /> : <FiCpu size={14} className="text-primary-400" />}
      </div>
      <div className={`max-w-[80%] space-y-2 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}>
          <ReactMarkdown
            className="text-sm leading-relaxed"
            components={{
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {/* Feedback scores for user messages */}
        {isUser && feedback?.overallScore != null && feedback.overallScore > 0 && (
          <div className="card p-3 space-y-2 text-left w-full max-w-xs">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Score</p>
            <ScoreBar label="Technical" score={feedback.technicalAccuracy} color="#6366f1" />
            <ScoreBar label="Communication" score={feedback.communication} color="#8b5cf6" />
            <ScoreBar label="Confidence" score={feedback.confidence} color="#a78bfa" />
          </div>
        )}
      </div>
    </div>
  );
};

const InterviewPage = () => {
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [config, setConfig] = useState({
    role: 'Software Engineer',
    difficulty: 'intermediate',
    focusArea: 'mixed',
    resumeId: ''
  });
  const [view, setView] = useState('setup'); // 'setup' | 'chat' | 'history'
  const messagesEndRef = useRef(null);

  useEffect(() => {
    Promise.allSettled([
      interviewAPI.getSessions(),
      resumeAPI.getAll()
    ]).then(([sessRes, resumeRes]) => {
      if (sessRes.status === 'fulfilled') setSessions(sessRes.value.data.sessions || []);
      if (resumeRes.status === 'fulfilled') {
        const r = resumeRes.value.data.resumes || [];
        setResumes(r);
        if (r.length > 0) setConfig(c => ({ ...c, resumeId: r[0]._id }));
      }
    });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const startSession = async () => {
    setStarting(true);
    try {
      const { data } = await interviewAPI.start(config);
      setSession(data.session);
      setMessages(data.session.messages);
      setView('chat');
      toast.success('Interview started! Good luck 🍀');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start session.');
    } finally {
      setStarting(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim() || loading) return;
    const userMsg = { role: 'user', content: answer, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setAnswer('');
    setLoading(true);

    try {
      const { data } = await interviewAPI.answer({ sessionId: session._id, answer });
      setMessages(prev => [...prev.slice(0, -1), ...data.messages]);
      if (data.status === 'completed') {
        toast.success(`Interview complete! Score: ${data.overallScore}/100 🎉`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit answer.');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAnswer();
    }
  };

  // Setup view
  if (view === 'setup') {
    return (
      <div className="space-y-8 animate-fade-in max-w-2xl">
        <div>
          <h2 className="section-title text-2xl">AI Interview Coach</h2>
          <p className="text-gray-500 mt-1">Practice with an AI interviewer that gives real-time scored feedback.</p>
        </div>

        {/* Existing sessions */}
        {sessions.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-300">Past Sessions</h3>
              <span className="badge-primary">{sessions.length}</span>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {sessions.slice(0, 5).map((s) => (
                <div key={s._id} className="flex items-center gap-3 p-2.5 rounded-xl bg-dark-800/50">
                  <FiMic size={14} className="text-primary-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{s.role}</p>
                    <p className="text-xs text-gray-500">{s.difficulty} · {new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                  {s.overallScore && <span className="badge-primary">{s.overallScore}/100</span>}
                  <span className={`badge ${s.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Config form */}
        <div className="card p-6 space-y-5">
          <h3 className="font-semibold text-gray-300">Configure Interview</h3>

          <div>
            <label className="label">Job Role</label>
            <div className="relative">
              <select
                className="input-field"
                value={config.role}
                onChange={(e) => setConfig({ ...config, role: e.target.value })}
              >
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Difficulty Level</label>
            <div className="grid grid-cols-3 gap-3">
              {DIFFICULTIES.map(({ value, label, desc }) => (
                <button
                  key={value}
                  onClick={() => setConfig({ ...config, difficulty: value })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    config.difficulty === value
                      ? 'border-primary-600 bg-primary-900/30 text-white'
                      : 'border-dark-border text-gray-500 hover:border-gray-600'
                  }`}
                >
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-xs opacity-70 mt-0.5">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Focus Area</label>
            <div className="flex flex-wrap gap-2">
              {FOCUS_AREAS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setConfig({ ...config, focusArea: value })}
                  className={`px-4 py-2 rounded-xl border text-sm font-medium transition-all ${
                    config.focusArea === value
                      ? 'border-primary-600 bg-primary-900/30 text-primary-300'
                      : 'border-dark-border text-gray-500 hover:border-gray-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {resumes.length > 0 && (
            <div>
              <label className="label">Resume Context (Optional)</label>
              <select
                className="input-field"
                value={config.resumeId}
                onChange={(e) => setConfig({ ...config, resumeId: e.target.value })}
              >
                <option value="">No resume (general questions)</option>
                {resumes.map(r => <option key={r._id} value={r._id}>{r.originalName}</option>)}
              </select>
            </div>
          )}

          <button
            onClick={startSession}
            disabled={starting}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3.5"
          >
            {starting ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Starting Interview...</>
            ) : (
              <><FiMic size={16} /> Start Interview Session</>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Chat view
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl animate-fade-in">
      {/* Chat header */}
      <div className="card p-4 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-700 to-accent-600 flex items-center justify-center">
            <FiMic size={16} className="text-white" />
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{session?.role} Interview</p>
            <p className="text-xs text-gray-500 capitalize">{session?.difficulty} · {session?.focusArea}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <FiStar size={11} className="text-amber-400" />
            {session?.questionsAsked || 1}/10 questions
          </span>
          <button
            onClick={() => { setView('setup'); setSession(null); setMessages([]); }}
            className="btn-secondary flex items-center gap-2 text-sm py-2"
          >
            <FiPlus size={14} /> New Session
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto chat-messages card p-4 mb-4 space-y-0">
        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="card p-4">
        <div className="flex gap-3 items-end">
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer... (Enter to send, Shift+Enter for new line)"
            className="flex-1 input-field resize-none min-h-[60px] max-h-32"
            rows={2}
            disabled={loading}
          />
          <button
            onClick={submitAnswer}
            disabled={!answer.trim() || loading}
            className="btn-primary p-3.5 flex items-center justify-center rounded-xl flex-shrink-0 h-14 w-14"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <FiSend size={18} />
            )}
          </button>
        </div>
        <p className="text-xs text-gray-600 mt-2">Press Enter to submit · Shift+Enter for new line</p>
      </div>
    </div>
  );
};

export default InterviewPage;
