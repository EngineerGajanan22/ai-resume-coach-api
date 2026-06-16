import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { resumeAPI } from '../services/api';
import toast from 'react-hot-toast';
import { FiUpload, FiFileText, FiTrash2, FiCheck, FiAlertCircle, FiFile } from 'react-icons/fi';
import { useEffect } from 'react';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const ResumeCard = ({ resume, onDelete }) => (
  <div className="card p-5 flex items-center gap-4 hover:border-primary-700/40 transition-all animate-slide-up">
    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-700/40 to-accent-700/20 border border-primary-700/30 flex items-center justify-center flex-shrink-0">
      <FiFile size={20} className="text-primary-400" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-white text-sm truncate">{resume.originalName}</p>
      <p className="text-xs text-gray-500 mt-0.5">{formatBytes(resume.fileSize)} · Uploaded {new Date(resume.createdAt).toLocaleDateString()}</p>
      {resume.analysis?.atsScore != null && (
        <div className="flex items-center gap-2 mt-2">
          <span className="badge-success">ATS: {resume.analysis.atsScore}/100</span>
          <span className="badge-primary">{resume.analysis.experience?.level || 'unknown'} level</span>
        </div>
      )}
    </div>
    <button
      onClick={() => onDelete(resume._id)}
      className="p-2 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-900/10 transition-colors"
      title="Delete resume"
    >
      <FiTrash2 size={16} />
    </button>
  </div>
);

import { useNavigate } from 'react-router-dom';

const ResumePage = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  const loadResumes = async () => {
    try {
      const { data } = await resumeAPI.getAll();
      setResumes(data.resumes || []);
    } catch {
      toast.error('Failed to load resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadResumes(); }, []);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      return toast.error('Only PDF files are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      return toast.error('File size must be less than 5MB.');
    }

    const formData = new FormData();
    formData.append('resume', file);

    setUploading(true);
    setUploadProgress('Uploading PDF...');

    try {
      setUploadProgress('Extracting text from PDF...');
      const { data } = await resumeAPI.upload(formData);
      setUploadProgress('Generating AI embeddings...');
      await new Promise(r => setTimeout(r, 500));
      toast.success(data.message || 'Resume uploaded!');
      await loadResumes();
      navigate('/analyze', { state: { autoAnalyze: true, resumeId: data.resume.id } });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  }, [navigate]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: uploading
  });

  const handleDelete = async (id) => {
    if (!confirm('Delete this resume?')) return;
    try {
      await resumeAPI.delete(id);
      setResumes(prev => prev.filter(r => r._id !== id));
      toast.success('Resume deleted.');
    } catch {
      toast.error('Delete failed.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl">
      <div>
        <h2 className="section-title text-2xl">My Resume</h2>
        <p className="text-gray-500 mt-1">Upload your PDF resume to unlock AI analysis and job matching.</p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
          ${isDragActive && !isDragReject ? 'border-primary-500 bg-primary-900/20' : ''}
          ${isDragReject ? 'border-red-500 bg-red-900/10' : ''}
          ${!isDragActive ? 'border-dark-border hover:border-primary-700/60 hover:bg-primary-900/10' : ''}
          ${uploading ? 'opacity-60 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />

        {uploading ? (
          <div className="flex flex-col items-center gap-4">
            <LoadingSpinner size="lg" />
            <div>
              <p className="text-primary-400 font-medium">{uploadProgress}</p>
              <p className="text-gray-600 text-sm mt-1">This may take a moment...</p>
            </div>
          </div>
        ) : isDragReject ? (
          <div className="flex flex-col items-center gap-3">
            <FiAlertCircle size={48} className="text-red-400" />
            <p className="text-red-400 font-medium">Only PDF files are accepted</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isDragActive ? 'bg-primary-600 scale-110' : 'bg-primary-900/40'}`}>
              <FiUpload size={28} className={isDragActive ? 'text-white' : 'text-primary-400'} />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">
                {isDragActive ? 'Drop your resume here' : 'Drop your resume here'}
              </p>
              <p className="text-gray-500 mt-1">or <span className="text-primary-400 hover:underline">browse files</span></p>
              <p className="text-xs text-gray-600 mt-3">PDF only · Max 5MB</p>
            </div>
          </div>
        )}
      </div>

      {/* Resume list */}
      <div>
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <LoadingSpinner />
          </div>
        ) : resumes.length === 0 ? (
          <div className="text-center py-16">
            <FiFileText size={48} className="text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">No resumes uploaded yet</p>
            <p className="text-gray-600 text-sm mt-1">Upload your first resume to get started</p>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-300">
                Uploaded Resumes <span className="text-primary-400">({resumes.length})</span>
              </h3>
            </div>
            <div className="space-y-3">
              {resumes.map(resume => (
                <ResumeCard key={resume._id} resume={resume} onDelete={handleDelete} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="card p-4 border-primary-800/30 bg-primary-900/10">
        <h4 className="text-sm font-semibold text-primary-300 mb-2 flex items-center gap-2">
          <FiCheck size={14} /> Tips for best results
        </h4>
        <ul className="text-xs text-gray-400 space-y-1 ml-4 list-disc">
          <li>Use a text-based PDF (not a scanned image)</li>
          <li>Include quantified achievements (e.g., "Improved performance by 40%")</li>
          <li>Use standard section headers: Experience, Education, Skills</li>
          <li>Keep formatting clean and consistent</li>
        </ul>
      </div>
    </div>
  );
};

export default ResumePage;
