import { useState, useEffect } from 'react';
import { resumeAPI, aiAPI, jobsAPI } from '../services/api';
import toast from 'react-hot-toast';
import { FiBriefcase, FiMapPin, FiDollarSign, FiZap, FiCheckCircle, FiXCircle, FiChevronDown, FiChevronUp, FiDatabase } from 'react-icons/fi';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const MatchPercentageBadge = ({ pct }) => {
  const color = pct >= 80 ? 'text-emerald-400 bg-emerald-900/30 border-emerald-700/30'
    : pct >= 60 ? 'text-amber-400 bg-amber-900/30 border-amber-700/30'
    : 'text-red-400 bg-red-900/30 border-red-700/30';
  return (
    <div className={`flex items-center justify-center w-16 h-16 rounded-xl border text-2xl font-bold font-display ${color}`}>
      {pct}%
    </div>
  );
};

const JobMatchCard = ({ match, index }) => {
  const [expanded, setExpanded] = useState(index === 0);
  const { job, matchPercentage, explanation, matchingSkills, missingSkills, recommendation, tips } = match;

  const recColor = recommendation === 'Strongly Recommended' ? 'badge-success'
    : recommendation === 'Recommended' ? 'badge-primary'
    : recommendation === 'Moderate Fit' ? 'badge-warning'
    : 'badge-danger';

  const formatSalary = (salary) => {
    if (!salary?.min) return 'Not specified';
    const fmt = (n) => n >= 1000 ? `${(n / 1000).toFixed(0)}k` : n;
    return `$${fmt(salary.min)} - $${fmt(salary.max)} ${salary.currency}`;
  };

  return (
    <div className="card overflow-hidden hover:border-primary-700/40 transition-all animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
      <div className="p-5">
        <div className="flex items-start gap-4">
          <MatchPercentageBadge pct={matchPercentage} />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start gap-2 mb-1">
              <h3 className="font-bold text-white text-lg leading-tight">{job.title}</h3>
              <span className={recColor}>{recommendation}</span>
            </div>
            <p className="text-primary-400 font-medium text-sm">{job.company}</p>
            <div className="flex flex-wrap gap-3 mt-2 text-gray-500 text-xs">
              <span className="flex items-center gap-1"><FiMapPin size={11} />{job.location}</span>
              <span className="flex items-center gap-1 capitalize"><FiBriefcase size={11} />{job.type} · {job.level}</span>
              <span className="flex items-center gap-1"><FiDollarSign size={11} />{formatSalary(job.salary)}</span>
            </div>
          </div>
        </div>

        {/* Quick skill chips */}
        {job.skills?.slice(0, 5).map((s, i) => (
          <span key={i} className="badge-primary mr-1.5 mt-3 inline-flex">{s}</span>
        ))}

        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full mt-4 flex items-center justify-center gap-2 text-gray-500 hover:text-gray-300 text-sm transition-colors"
        >
          {expanded ? <><FiChevronUp size={14} /> Hide details</> : <><FiChevronDown size={14} /> View AI analysis</>}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-dark-border p-5 space-y-4 bg-dark-800/30 animate-fade-in">
          {/* AI Explanation */}
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">AI Match Analysis</p>
            <p className="text-gray-300 text-sm leading-relaxed">{explanation}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Matching skills */}
            {matchingSkills?.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wider text-emerald-500 font-semibold mb-2 flex items-center gap-1">
                  <FiCheckCircle size={11} /> Matching Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {matchingSkills.map((s, i) => (
                    <span key={i} className="badge-success text-xs">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Missing skills */}
            {missingSkills?.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wider text-red-400 font-semibold mb-2 flex items-center gap-1">
                  <FiXCircle size={11} /> Missing Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingSkills.map((s, i) => (
                    <span key={i} className="badge-danger text-xs">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tips */}
          {tips?.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-primary-400 font-semibold mb-2">💡 Tips to Improve Match</p>
              <ul className="space-y-1">
                {tips.map((tip, i) => (
                  <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
                    <span className="text-primary-500 mt-0.5">→</span> {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const JobMatchPage = () => {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [fetchingResumes, setFetchingResumes] = useState(true);

  useEffect(() => {
    resumeAPI.getAll()
      .then(({ data }) => {
        setResumes(data.resumes || []);
        if (data.resumes?.length > 0) setSelectedResume(data.resumes[0]._id);
      })
      .catch(() => toast.error('Failed to load resumes.'))
      .finally(() => setFetchingResumes(false));
  }, []);

  const handleMatch = async () => {
    if (!selectedResume) return toast.error('Please select a resume first.');
    setLoading(true);
    setMatches([]);
    try {
      const { data } = await aiAPI.matchJobs(selectedResume);
      if (data.matches?.length === 0) {
        toast('No jobs in database. Click "Seed Jobs" first.', { icon: '📋' });
      } else {
        setMatches(data.matches);
        toast.success(`Found ${data.matches.length} job matches!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Job matching failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeedJobs = async () => {
    setSeeding(true);
    try {
      const { data } = await jobsAPI.seed();
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Seeding failed.');
    } finally {
      setSeeding(false);
    }
  };

  if (fetchingResumes) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="section-title text-2xl">AI Job Matching</h2>
        <p className="text-gray-500 mt-1">Our AI uses semantic embeddings to find the best-matching jobs for your resume.</p>
      </div>

      {/* Controls */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="label">Select Resume</label>
            {resumes.length === 0 ? (
              <p className="text-gray-500 text-sm mt-2">No resumes found. <a href="/resume" className="text-primary-400 hover:underline">Upload one →</a></p>
            ) : (
              <select className="input-field" value={selectedResume} onChange={(e) => setSelectedResume(e.target.value)}>
                {resumes.map(r => (<option key={r._id} value={r._id}>{r.originalName}</option>))}
              </select>
            )}
          </div>
          <div className="flex items-end gap-3">
            <button
              onClick={handleSeedJobs}
              disabled={seeding}
              className="btn-secondary flex items-center gap-2 py-3 whitespace-nowrap"
              title="Populate database with sample jobs"
            >
              {seeding ? <div className="w-4 h-4 border-2 border-gray-500/30 border-t-gray-300 rounded-full animate-spin" /> : <FiDatabase size={15} />}
              Seed Jobs
            </button>
            <button
              onClick={handleMatch}
              disabled={loading || !selectedResume || resumes.length === 0}
              className="btn-primary flex items-center gap-2 whitespace-nowrap py-3"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Matching...</>
              ) : (
                <><FiZap size={16} /> Match Jobs</>
              )}
            </button>
          </div>
        </div>

        {loading && (
          <div className="mt-6 text-center">
            <div className="text-gray-400 text-sm space-y-1 animate-pulse">
              <p>🔍 Generating resume embeddings...</p>
              <p>🧠 Computing semantic similarity with 8 jobs...</p>
              <p>🤖 Getting AI explanations for top matches...</p>
            </div>
          </div>
        )}
      </div>

      {/* How it works */}
      {matches.length === 0 && !loading && (
        <div className="card p-6">
          <h3 className="font-semibold text-gray-300 mb-4">How Job Matching Works</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { step: '1', title: 'Embed Resume', desc: 'Your resume text is converted into a 1536-dimensional vector using OpenAI embeddings.' },
              { step: '2', title: 'Cosine Similarity', desc: 'Your embedding is compared with all job embeddings using cosine similarity.' },
              { step: '3', title: 'AI Explanation', desc: 'GPT-4o explains why you match each job and what skills to add.' },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-primary-700/40 border border-primary-600/30 flex items-center justify-center text-primary-400 font-bold text-sm flex-shrink-0">{step}</div>
                <div>
                  <p className="font-semibold text-white text-sm">{title}</p>
                  <p className="text-gray-500 text-xs mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {matches.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-300">
            Top Matches <span className="text-primary-400">({matches.length})</span>
          </h3>
          {matches.map((match, i) => (
            <JobMatchCard key={match.job.id} match={match} index={i} />
          ))}
        </div>
      )}
    </div>
  );
};

export default JobMatchPage;
