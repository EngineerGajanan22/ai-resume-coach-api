import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resumeAPI, interviewAPI } from '../services/api';
import { FiFileText, FiBarChart2, FiBriefcase, FiMic, FiArrowRight, FiTrendingUp, FiClock } from 'react-icons/fi';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const StatCard = ({ icon: Icon, label, value, color, to }) => (
  <Link to={to} className="stat-card flex items-center gap-4 hover:scale-[1.02] transition-all">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
      <Icon size={22} className="text-white" />
    </div>
    <div className="flex-1">
      <p className="text-gray-400 text-sm">{label}</p>
      <p className="text-2xl font-bold text-white font-display">{value}</p>
    </div>
    <FiArrowRight className="text-gray-600" size={16} />
  </Link>
);

const QuickAction = ({ icon: Icon, title, desc, to, gradient }) => (
  <Link to={to} className="card p-5 hover:border-primary-700/40 hover:scale-[1.01] transition-all group cursor-pointer">
    <div className={`w-10 h-10 rounded-xl mb-3 flex items-center justify-center ${gradient}`}>
      <Icon size={18} className="text-white" />
    </div>
    <h3 className="font-semibold text-white mb-1 group-hover:text-primary-300 transition-colors">{title}</h3>
    <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
    <div className="flex items-center gap-1 mt-3 text-primary-400 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
      Get started <FiArrowRight size={14} />
    </div>
  </Link>
);

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ resumes: 0, sessions: 0 });
  const [loading, setLoading] = useState(true);
  const [recentSessions, setRecentSessions] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [resumesRes, sessionsRes] = await Promise.allSettled([
          resumeAPI.getAll(),
          interviewAPI.getSessions()
        ]);
        if (resumesRes.status === 'fulfilled') {
          setStats(s => ({ ...s, resumes: resumesRes.value.data.resumes?.length || 0 }));
        }
        if (sessionsRes.status === 'fulfilled') {
          const sessions = sessionsRes.value.data.sessions || [];
          setStats(s => ({ ...s, sessions: sessions.length }));
          setRecentSessions(sessions.slice(0, 3));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <LoadingSpinner size="lg" />
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-2xl p-8 bg-gradient-to-r from-primary-900/80 via-dark-card to-accent-900/40 border border-primary-800/30">
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="relative z-10">
          <p className="text-primary-300 text-sm font-medium mb-1">{greeting} 👋</p>
          <h2 className="text-3xl font-bold font-display text-white mb-2">{user?.name}</h2>
          <p className="text-gray-400 max-w-md">
            Ready to supercharge your job search? Upload your resume and let AI do the heavy lifting.
          </p>
          <div className="flex gap-3 mt-5">
            <Link to="/resume" className="btn-primary text-sm px-5 py-2.5 inline-flex items-center gap-2">
              <FiFileText size={15} /> Upload Resume
            </Link>
            <Link to="/interview" className="btn-secondary text-sm px-5 py-2.5 inline-flex items-center gap-2">
              <FiMic size={15} /> Practice Interview
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div>
        <h3 className="text-lg font-semibold text-gray-300 mb-4">Your Progress</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={FiFileText} label="Resumes Uploaded" value={stats.resumes} color="bg-primary-700" to="/resume" />
          <StatCard icon={FiMic} label="Interview Sessions" value={stats.sessions} color="bg-accent-600" to="/interview" />
          <StatCard icon={FiBarChart2} label="AI Analyses" value={stats.resumes} color="bg-indigo-700" to="/analyze" />
          <StatCard icon={FiBriefcase} label="Jobs Matched" value="8+" color="bg-violet-700" to="/job-match" />
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-lg font-semibold text-gray-300 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickAction icon={FiFileText} title="Upload Resume" desc="Upload your PDF resume and extract text for AI analysis." to="/resume" gradient="bg-gradient-to-br from-primary-700 to-primary-600" />
          <QuickAction icon={FiBarChart2} title="Analyze Resume" desc="Get ATS score, skill gaps, and improvement suggestions." to="/analyze" gradient="bg-gradient-to-br from-indigo-700 to-indigo-600" />
          <QuickAction icon={FiBriefcase} title="Match Jobs" desc="Find jobs that match your resume using AI embeddings." to="/job-match" gradient="bg-gradient-to-br from-violet-700 to-accent-600" />
          <QuickAction icon={FiMic} title="Mock Interview" desc="Practice with an AI interviewer and get scored feedback." to="/interview" gradient="bg-gradient-to-br from-rose-700 to-pink-600" />
        </div>
      </div>

      {/* Recent interview sessions */}
      {recentSessions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-300">Recent Interview Sessions</h3>
            <Link to="/interview" className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1">
              View all <FiArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {recentSessions.map((session) => (
              <div key={session._id} className="card p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-accent-700/30 flex items-center justify-center flex-shrink-0">
                  <FiMic size={16} className="text-accent-400" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-white text-sm">{session.role}</p>
                  <p className="text-xs text-gray-500">{session.difficulty} · {session.focusArea}</p>
                </div>
                <div className="flex items-center gap-3">
                  {session.overallScore && (
                    <span className="badge-primary">{session.overallScore}/100</span>
                  )}
                  <span className={`badge ${session.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                    {session.status}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-gray-600 text-xs">
                  <FiClock size={12} />
                  {new Date(session.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tips banner */}
      <div className="card p-5 border-primary-800/30">
        <div className="flex items-center gap-3">
          <FiTrendingUp className="text-primary-400 flex-shrink-0" size={20} />
          <div>
            <p className="font-medium text-white text-sm">💡 Pro Tip</p>
            <p className="text-gray-400 text-sm mt-0.5">
              After uploading your resume, run the AI Analyzer to get your ATS score, then use Job Match to find the best-fit roles. Practice the interview coach for those roles for maximum impact!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
