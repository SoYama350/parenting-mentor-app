import React from 'react';
import { auth, signInWithGoogle } from '../lib/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { 
  Baby, 
  MessageSquare, 
  Users, 
  Trophy, 
  LogOut, 
  Menu, 
  X,
  Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const [user, setUser] = React.useState<User | null>(null);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Baby },
    { id: 'mentor', label: 'Mentor', icon: MessageSquare },
    { id: 'milestones', label: 'Milestones', icon: Trophy },
    { id: 'forum', label: 'Community', icon: Users },
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-[#fdfaf5] flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-orange-100"
        >
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6 text-orange-500">
            <Baby size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">NurtureAI</h1>
          <p className="text-gray-500 mb-8">Your compassionate AI parenting mentor. Stress less, love more.</p>
          <button
            onClick={signInWithGoogle}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-orange-200"
          >
            Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdfaf5] text-gray-900 pb-20 md:pb-0 md:pl-20">
      {/* Mobile Top Bar */}
      <header className="md:hidden bg-white/80 backdrop-blur-md sticky top-0 z-30 px-4 py-4 border-bottom border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center text-white">
            <Baby size={18} />
          </div>
          <span className="font-bold text-lg tracking-tight">NurtureAI</span>
        </div>
        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-500">
          {isMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* Sidebar Navigation (Desktop) */}
      <nav className="hidden md:flex fixed left-0 top-0 bottom-0 w-20 bg-white border-r border-gray-100 flex-col items-center py-8 z-40">
        <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center text-white mb-12 shadow-lg shadow-orange-100">
          <Baby size={28} />
        </div>
        
        <div className="flex-1 flex flex-col gap-8">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "p-3 rounded-xl transition-all relative group",
                activeTab === item.id ? "bg-orange-50 text-orange-500" : "text-gray-400 hover:text-gray-600"
              )}
            >
              <item.icon size={24} />
              <span className="absolute left-full ml-4 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                {item.label}
              </span>
              {activeTab === item.id && (
                <motion.div layoutId="activeNav" className="absolute left-0 top-0 bottom-0 w-1 bg-orange-500 rounded-r-full" />
              )}
            </button>
          ))}
        </div>

        <button onClick={() => signOut(auth)} className="p-3 text-gray-400 hover:text-red-500 transition-colors">
          <LogOut size={24} />
        </button>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setIsMenuOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="absolute right-0 top-0 bottom-0 w-64 bg-white p-6 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex flex-col gap-6 pt-10">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsMenuOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl font-medium transition-all",
                      activeTab === item.id ? "bg-orange-50 text-orange-500" : "text-gray-500 hover:bg-gray-50"
                    )}
                  >
                    <item.icon size={20} />
                    {item.label}
                  </button>
                ))}
                <div className="h-px bg-gray-100 my-2" />
                <button 
                  onClick={() => signOut(auth)}
                  className="flex items-center gap-4 p-4 rounded-2xl font-medium text-red-500 hover:bg-red-50 transition-all"
                >
                  <LogOut size={20} />
                  Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-5xl mx-auto p-4 md:p-10">
        {children}
      </main>

      {/* Mobile Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-2 flex items-center justify-around z-30 pb-safe">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={cn(
              "flex flex-col items-center gap-1 p-2 transition-all",
              activeTab === item.id ? "text-orange-500" : "text-gray-400"
            )}
          >
            <item.icon size={22} />
            <span className="text-[10px] font-medium uppercase tracking-wider">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
