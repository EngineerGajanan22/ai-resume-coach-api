import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { resumeAPI, aiAPI } from '../services/api';

import toast from 'react-hot-toast';
import { FiZap, FiTarget, FiAlertCircle, FiCheckCircle, FiChevronDown, FiChevronUp, FiTrendingUp } from 'react-icons/fi';
import LoadingSpinner from '../components/ui/LoadingSpinner';

// Removed SkillTag and ScoreRing

const SuggestionItem = ({ text, index }) => (
  <div className="flex gap-3 p-3 rounded-xl bg-dark-800/50 hover:bg-dark-800 transition-colors">
    <div className="w-6 h-6 rounded-full bg-primary-700/40 flex items-center justify-center text-primary-400 text-xs font-bold flex-shrink-0 mt-0.5">
      {index + 1}
    </div>
    <p className="text-gray-300 text-sm leading-relaxed">{text}</p>
  </div>
);

const AnalyzePage = () => {
  const location = useLocation();
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingResumes, setFetchingResumes] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(true);

  useEffect(() => {
    resumeAPI.getAll()
      .then(({ data }) => {
        setResumes(data.resumes || []);
        if (data.resumes?.length > 0) {
          const targetResumeId = location.state?.resumeId || data.resumes[0]._id;
          setSelectedResume(targetResumeId);
          const resume = data.resumes.find(r => r._id === targetResumeId) || data.resumes[0];
          if (resume.analysis?.atsScore != null) {
            setAnalysis(resume.analysis);
          }
        }
      })
      .catch(() => toast.error('Failed to load resumes.'))
      .finally(() => setFetchingResumes(false));
  }, []);

  const handleResumeSelect = (id) => {
    setSelectedResume(id);
    setAnalysis(null);
    const resume = resumes.find(r => r._id === id);
    if (resume?.analysis?.atsScore != null) {
      setAnalysis(resume.analysis);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedResume) return toast.error('Please select a resume first.');
    setLoading(true);
    setAnalysis(null);
    try {
      const { data } = await aiAPI.analyze(selectedResume);
      setAnalysis(data.analysis);
      toast.success('Resume analyzed successfully! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Analysis failed. Check your OpenAI API key.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedResume && location.state?.autoAnalyze && !analysis && !loading) {
      handleAnalyze();
      window.history.replaceState({}, document.title);
    }
  }, [selectedResume, location.state?.autoAnalyze]);

  // Build radar data from analysis (removed)

  if (fetchingResumes) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="section-title text-2xl">AI Resume Analyzer</h2>
        <p className="text-gray-500 mt-1">Get your ATS score, skill gaps, and actionable improvements powered by GPT-4o.</p>
      </div>

      {/* Resume selector + analyze button */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="label">Select Resume</label>
            {resumes.length === 0 ? (
              <p className="text-gray-500 text-sm mt-2">No resumes found. <a href="/resume" className="text-primary-400 hover:underline">Upload one first →</a></p>
            ) : (
              <select
                className="input-field"
                value={selectedResume}
                onChange={(e) => handleResumeSelect(e.target.value)}
              >
                {resumes.map(r => (
                  <option key={r._id} value={r._id}>{r.originalName}</option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-end">
            <button
              onClick={handleAnalyze}
              disabled={loading || !selectedResume || resumes.length === 0}
              className="btn-primary flex items-center gap-2 whitespace-nowrap px-6 py-3"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analyzing...</>
              ) : (
                <><FiZap size={16} /> Analyze with AI</>
              )}
            </button>
          </div>
        </div>

        {loading && (
          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm animate-pulse">🤖 AI is analyzing your resume... This may take 10-20 seconds</p>
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="space-y-6 animate-fade-in-up">
          {/* Strengths (What is best) */}
          {analysis.strengths?.length > 0 && (
            <div className="card p-6">
              <h3 className="font-semibold text-gray-300 mb-4 flex items-center gap-2">
                <FiTrendingUp className="text-primary-400" size={16} /> What is Best on Your Resume (Key Strengths)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {analysis.strengths.map((s, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-emerald-900/10 border border-emerald-700/20 rounded-xl">
                    <FiCheckCircle size={18} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-emerald-300 leading-relaxed">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Improvement suggestions (What to improve) */}
          {analysis.suggestions?.length > 0 && (
            <div className="card p-6">
              <button
                className="w-full flex items-center justify-between"
                onClick={() => setShowSuggestions(!showSuggestions)}
              >
                <h3 className="font-semibold text-gray-300 flex items-center gap-2">
                  <FiTarget className="text-primary-400" size={16} />
                  Improvement Suggestions ({analysis.suggestions.length})
                </h3>
                {showSuggestions ? <FiChevronUp className="text-gray-500" /> : <FiChevronDown className="text-gray-500" />}
              </button>
              {showSuggestions && (
                <div className="mt-4 space-y-2">
                  {analysis.suggestions.map((s, i) => (
                    <SuggestionItem key={i} text={s} index={i} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AnalyzePage;
