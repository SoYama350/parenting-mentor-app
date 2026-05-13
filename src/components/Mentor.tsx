import React from 'react';
import { 
  Send, 
  Mic, 
  MicOff, 
  Sparkles, 
  History,
  Info,
  ChevronRight,
  Brain,
  Trophy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { generateParentingAdvice } from '../lib/gemini';
import { cn } from '../lib/utils';
import { addDoc, collection, serverTimestamp, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../lib/firebase';
import { VoiceInputButton } from './VoiceInputButton';

interface MentorProps {
  activeChild: any;
}

const BehaviorOptionsWindow: React.FC<{ dataString: string }> = ({ dataString }) => {
  const [activeIndex, setActiveIndex] = React.useState(0);
  
  try {
    const jsonString = dataString.split('<options_data>')[1].split('</options_data>')[0].trim();
    const options = JSON.parse(jsonString);

    return (
      <div className="mt-6 bg-white rounded-3xl border-2 border-orange-100 overflow-hidden shadow-xl">
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 p-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Brain size={20} />
            <h4 className="font-bold text-sm">Strategic Solutions</h4>
          </div>
          <div className="px-2 py-1 bg-white/20 rounded text-[10px] font-black tracking-tighter uppercase">
            3 Experts Approaches
          </div>
        </div>
        
        <div className="flex bg-orange-50/30 p-1">
          {options.map((opt: any, i: number) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={cn(
                "flex-1 py-3 px-2 text-[10px] font-black uppercase tracking-wider transition-all rounded-xl",
                activeIndex === i 
                  ? "bg-white text-orange-600 shadow-sm" 
                  : "text-gray-400 hover:bg-white/50"
              )}
            >
              {opt.title}
            </button>
          ))}
        </div>
        
        <AnimatePresence mode="wait">
          <motion.div
            key={activeIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
               <div className="flex items-center gap-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                    options[activeIndex].practicality === 'High' ? "bg-green-100 text-green-700" :
                    options[activeIndex].practicality === 'Medium' ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"
                  )}>
                    Realism: {options[activeIndex].practicality}
                  </span>
               </div>
               <div className="flex items-center gap-1">
                  <Trophy size={14} className="text-orange-500" />
                  <span className="text-xs font-black text-gray-900">{options[activeIndex].successRate}% Success</span>
               </div>
            </div>

            <p className="text-sm text-gray-700 leading-relaxed font-medium">
              {options[activeIndex].details}
            </p>

            <div className="bg-gray-50 rounded-2xl p-4 space-y-2 border border-gray-100">
              <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Implementation Steps</p>
              <p className="text-sm text-gray-600 leading-relaxed">{options[activeIndex].steps}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                <p className="text-[10px] font-black uppercase text-emerald-600 mb-1">Benefits</p>
                <p className="text-[11px] text-emerald-800 leading-tight">{options[activeIndex].pros}</p>
              </div>
              <div className="p-3 bg-rose-50/50 rounded-2xl border border-rose-100">
                <p className="text-[10px] font-black uppercase text-rose-600 mb-1">Challenges</p>
                <p className="text-[11px] text-rose-800 leading-tight">{options[activeIndex].cons}</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  } catch (e) {
    return null;
  }
};

const MessageBubble: React.FC<{ msg: any }> = ({ msg }) => {
  const [showFull, setShowFull] = React.useState(false);
  const isBehaviorQuery = msg.role === 'assistant' && msg.content.includes('<options_data>');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex w-full",
        msg.role === 'user' ? "justify-end" : "justify-start"
      )}
    >
      <div className={cn(
        "max-w-[90%] rounded-3xl p-5 shadow-md transition-all",
        msg.role === 'user' 
          ? "bg-orange-500 text-white rounded-tr-none" 
          : "bg-white border border-orange-100 rounded-tl-none prose prose-orange prose-sm md:prose-base max-w-none"
      )}>
        {msg.role === 'user' ? (
          <p className="font-medium">{msg.content}</p>
        ) : (
          <div className="markdown-content">
            <div className={cn(!showFull && isBehaviorQuery ? "line-clamp-4 overflow-hidden" : "")}>
              <ReactMarkdown>
                {msg.content.includes('<options_data>') 
                  ? msg.content.split('<options_data>')[0] 
                  : msg.content}
              </ReactMarkdown>
            </div>
            
            {isBehaviorQuery && (
              <button 
                onClick={() => setShowFull(!showFull)}
                className="mt-2 text-xs font-bold text-orange-500 hover:text-orange-600 underline underline-offset-4"
              >
                {showFull ? "Show less reasoning" : "Read full expert reasoning"}
              </button>
            )}
            
            {isBehaviorQuery && (
              <BehaviorOptionsWindow dataString={msg.content} />
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

const Mentor: React.FC<MentorProps> = ({ activeChild }) => {
  const [input, setInput] = React.useState('');
  const [messages, setMessages] = React.useState<any[]>([]);
  const [isTyping, setIsTyping] = React.useState(false);

  React.useEffect(() => {
    // Load chat history
    loadHistory();
  }, [activeChild]);

  const loadHistory = async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(
        collection(db, 'advice'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('timestamp', 'desc'),
        limit(10)
      );
      const snapshot = await getDocs(q);
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).reverse();
      setMessages(history.map(h => [
        { role: 'user', content: (h as any).query },
        { role: 'assistant', content: (h as any).response }
      ]).flat());
    } catch (error) {
      console.error("Error loading chat history", error);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !auth.currentUser) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsTyping(true);

    try {
      const response = await generateParentingAdvice(userMessage, activeChild);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
      
      // Save to Firestore
      const advicePath = 'advice';
      try {
        await addDoc(collection(db, advicePath), {
          userId: auth.currentUser.uid,
          childId: activeChild?.id || 'none',
          query: userMessage,
          response: response,
          timestamp: serverTimestamp(),
          type: 'problem'
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, advicePath);
      }
    } catch (error) {
      console.error("Error getting advice:", error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] md:h-[calc(100vh-80px)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
            Parenting Mentor
          </h2>
          <p className="text-sm text-gray-400">Personalized support for your journey</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 rounded-full border border-amber-100">
          <Sparkles size={14} className="text-amber-500" />
          <span className="text-xs font-semibold text-amber-700">AI Powered</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-6 pr-2 mb-4 scrollbar-hide">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center text-orange-500">
              <Brain size={32} />
            </div>
            <h3 className="text-lg font-semibold text-gray-700">How can I help you today?</h3>
            <p className="text-sm text-gray-400 max-w-xs">Ask me about infant sleep, toddler tantrums, or any parenting challenge you're facing.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg mt-8">
              {[
                "My 2-year-old is having huge tantrums, what can I do?",
                "How can I help my baby sleep through the night?",
                "My child is starting a stealing habit, help!",
                "I'm feeling very burnt out and anxious."
              ].map((q, i) => (
                <button 
                  key={i}
                  onClick={() => setInput(q)}
                  className="p-3 text-left text-xs bg-white border border-gray-100 rounded-xl hover:border-orange-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} msg={msg} />
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-orange-300 rounded-full animate-bounce" />
              <span className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 bg-[#fdfaf5] pt-2">
        <div className="relative group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type or use voice to ask anything..."
            className="w-full bg-white border-2 border-gray-100 focus:border-orange-500 transition-all rounded-2xl py-4 pl-4 pr-24 outline-none shadow-sm"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <VoiceInputButton 
              onTranscription={(text) => setInput(text)}
              size={20}
              className="p-2"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="p-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 disabled:opacity-50 disabled:hover:bg-orange-500 transition-all"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Mentor;
