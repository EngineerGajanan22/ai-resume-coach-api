import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  FiHome, FiFileText, FiBarChart2, FiBriefcase, FiMic, 
  FiLogOut, FiMenu, FiX, FiChevronRight, FiUser, FiZap
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', icon: FiHome, label: 'Dashboard' },
  { to: '/resume', icon: FiFileText, label: 'My Resume' },
  { to: '/analyze', icon: FiBarChart2, label: 'AI Analyzer' },
  { to: '/job-match', icon: FiBriefcase, label: 'Job Match' },
  { to: '/interview', icon: FiMic, label: 'Interview Coach' },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully!');
    navigate('/login');
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed left-0 top-0 h-full w-64 z-30 
        bg-dark-card border-r border-dark-border
        flex flex-col
        transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-dark-border">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold font-display gradient-text">AI Resume</h1>
              <p className="text-xs text-gray-500 -mt-0.5">& Interview Coach</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center">
              <FiZap className="text-white text-sm" />
            </div>
            <button onClick={onClose} className="lg:hidden text-gray-500 hover:text-white">
              <FiX size={20} />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                isActive ? 'sidebar-link-active' : 'sidebar-link'
              }
            >
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              <FiChevronRight size={14} className="opacity-40" />
            </NavLink>
          ))}
        </nav>

        {/* User Profile */}
        <div className="p-4 border-t border-dark-border">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-dark-800/50 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center flex-shrink-0">
              <FiUser className="text-white text-sm" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 
                       hover:text-red-400 hover:bg-red-900/10 transition-all duration-200 text-sm font-medium"
          >
            <FiLogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

const Header = ({ onMenuClick }) => {
  const { user } = useAuth();
  return (
    <header className="h-16 border-b border-dark-border bg-dark-card/50 backdrop-blur-sm flex items-center px-6 gap-4">
      <button
        onClick={onMenuClick}
        className="lg:hidden text-gray-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
      >
        <FiMenu size={20} />
      </button>
      <div className="flex-1" />
      <div className="flex items-center gap-3">
        <span className="badge-primary text-xs hidden sm:flex">
          <FiZap size={10} />
          {user?.subscription || 'Free'} Plan
        </span>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center">
          <span className="text-white text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
        </div>
      </div>
    </header>
  );
};

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-dark-900">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      {/* Main content */}
      <div className="lg:ml-64 min-h-screen flex flex-col">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
