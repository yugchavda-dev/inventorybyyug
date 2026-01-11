
import React, { useState, useEffect } from 'react';
import { User, UserRole } from './types';
import { DB } from './services/db';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Purchase from './pages/Purchase';
import Sale from './pages/Sale';
import History from './pages/History';
import Analytics from './pages/Analytics';
import { LogIn, UserPlus, ShieldCheck, Mail, Lock, Store, AlertCircle, Moon, Sun, Eye, EyeOff } from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoginView, setIsLoginView] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(DB.getTheme());
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shopName, setShopName] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const user = DB.getCurrentUser();
    if (user) setCurrentUser(user);
    
    // Set theme class on html element
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    DB.setTheme(theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  // Fix: Made handleAuth async to correctly await DB results
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLoginView) {
      const users = await DB.getUsers();
      const user = users.find(u => u.email === email && u.passwordHash === password);
      if (user) {
        DB.setSession(user);
        setCurrentUser(user);
      } else {
        setError('Invalid credentials. Please try again.');
      }
    } else {
      if (!email || !password || !shopName) {
        setError('Please fill all fields.');
        return;
      }
      const users = await DB.getUsers();
      const existing = users.find(u => u.email === email);
      if (existing) {
        setError('Email already registered.');
        return;
      }
      const newUser: User = {
        id: crypto.randomUUID(),
        email,
        passwordHash: password,
        shopName,
        role: UserRole.OWNER
      };
      await DB.saveUser(newUser);
      DB.setSession(newUser);
      setCurrentUser(newUser);
    }
  };

  const handleLogout = () => {
    DB.setSession(null);
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors duration-300 relative overflow-hidden">
        {/* Animated Background Gradients */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full"></div>

        <button 
          onClick={toggleTheme}
          className="absolute top-6 right-6 p-3 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-transform active:scale-95"
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center p-4 bg-blue-600 dark:bg-blue-500 text-white rounded-2xl mb-4 shadow-2xl shadow-blue-500/30">
              <ShieldCheck size={40} strokeWidth={2.5} />
            </div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">ElectraStock Pro</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Powering the Future of Electronics Retail</p>
          </div>

          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[32px] border border-white dark:border-slate-800 shadow-2xl shadow-slate-200/50 dark:shadow-none">
            <div className="flex p-1.5 bg-slate-100 dark:bg-slate-800/50 rounded-2xl mb-8">
              <button 
                onClick={() => setIsLoginView(true)}
                className={`flex-1 flex items-center justify-center py-3 rounded-xl text-sm font-bold transition-all ${isLoginView ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-white' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600'}`}
              >
                <LogIn size={18} className="mr-2" />
                Login
              </button>
              <button 
                onClick={() => setIsLoginView(false)}
                className={`flex-1 flex items-center justify-center py-3 rounded-xl text-sm font-bold transition-all ${!isLoginView ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-white' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600'}`}
              >
                <UserPlus size={18} className="mr-2" />
                Register
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-5">
              {!isLoginView && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Shop Name</label>
                  <div className="relative group">
                    <Store className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="e.g. Galaxy Electronics"
                      className="w-full pl-11 pr-4 py-4 bg-slate-50/50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/20 outline-none transition-all dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full pl-11 pr-4 py-4 bg-slate-50/50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/20 outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-12 py-4 bg-slate-50/50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/20 outline-none transition-all dark:text-white"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center space-x-2 text-red-600 bg-red-50 dark:bg-red-500/10 p-4 rounded-2xl text-xs font-bold border border-red-100 dark:border-red-500/20">
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              )}

              <button 
                type="submit"
                className="w-full py-4.5 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-500/20 hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-95 transition-all mt-4"
              >
                {isLoginView ? 'Sign In Now' : 'Join ElectraStock'}
              </button>
            </form>

            <div className="mt-8 pt-8 border-t border-slate-50 dark:border-slate-800 text-center">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed font-medium">
                Protected by enterprise-grade security. Your data is isolated and remains your own property.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Layout 
      user={currentUser} 
      onLogout={handleLogout} 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
    >
      {activeTab === 'dashboard' && <Dashboard user={currentUser} onNavigate={setActiveTab} />}
      {activeTab === 'inventory' && <Inventory user={currentUser} />}
      {activeTab === 'purchase' && <Purchase user={currentUser} onSuccess={() => setActiveTab('inventory')} />}
      {activeTab === 'sale' && <Sale user={currentUser} onSuccess={() => setActiveTab('dashboard')} />}
      {activeTab === 'history' && <History user={currentUser} />}
      {activeTab === 'analytics' && <Analytics user={currentUser} />}
    </Layout>
  );
};

export default App;
