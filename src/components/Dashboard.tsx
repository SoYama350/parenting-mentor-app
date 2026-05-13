import React from 'react';
import { 
  Plus, 
  Calendar, 
  Trash2, 
  TrendingUp, 
  Coffee, 
  Moon, 
  Smile, 
  Activity as ActivityIcon,
  Baby,
  ChevronRight
} from 'lucide-react';
import { motion } from 'motion/react';
import { collection, addDoc, onSnapshot, query, where, orderBy, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../lib/firebase';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { VoiceInputButton } from './VoiceInputButton';

interface DashboardProps {
  onSelectMentor: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onSelectMentor }) => {
  const [children, setChildren] = React.useState<any[]>([]);
  const [activities, setActivities] = React.useState<any[]>([]);
  const [showAddChild, setShowAddChild] = React.useState(false);
  const [newChildName, setNewChildName] = React.useState('');
  const [newChildBirthDate, setNewChildBirthDate] = React.useState('');
  const [newChildGender, setNewChildGender] = React.useState<'boy' | 'girl' | 'other'>('boy');

  const [activeChildId, setActiveChildId] = React.useState<string | null>(null);

  const [isVoiceLogging, setIsVoiceLogging] = React.useState(false);
  const [voiceLogText, setVoiceLogText] = React.useState('');

  const handleVoiceLogTranscription = (text: string) => {
    setVoiceLogText(text);
    // In a real app we might use AI to parse this, but for now we'll just log it as 'other'
    handleLogActivity('other', text);
  };

  React.useEffect(() => {
    if (!auth.currentUser) return;

    // Listen to children
    const qChildren = query(collection(db, 'children'), where('parentId', '==', auth.currentUser.uid));
    const unsubscribeChildren = onSnapshot(qChildren, (sn) => {
      const data = sn.docs.map(d => ({ id: d.id, ...d.data() }));
      setChildren(data);
      if (data.length > 0 && !activeChildId) {
        setActiveChildId(data[0].id);
      }
    });

    return () => unsubscribeChildren();
  }, []);

  React.useEffect(() => {
    if (!activeChildId) return;

    const qActivities = query(
      collection(db, 'activities'), 
      where('childId', '==', activeChildId),
      where('parentId', '==', auth.currentUser.uid),
      orderBy('timestamp', 'desc')
    );
    const unsubscribeActivities = onSnapshot(qActivities, (sn) => {
      setActivities(sn.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.error("Activity stream error", err);
    });

    return () => unsubscribeActivities();
  }, [activeChildId]);

  const handleAddChild = async () => {
    if (!auth.currentUser || !newChildName || !newChildBirthDate) return;
    
    try {
      await addDoc(collection(db, 'children'), {
        parentId: auth.currentUser.uid,
        name: newChildName,
        birthDate: newChildBirthDate,
        gender: newChildGender,
        createdAt: serverTimestamp()
      });
      setShowAddChild(false);
      setNewChildName('');
      setNewChildBirthDate('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogActivity = async (type: string, description: string) => {
    if (!activeChildId || !auth.currentUser) return;
    try {
      await addDoc(collection(db, 'activities'), {
        childId: activeChildId,
        parentId: auth.currentUser.uid,
        type,
        description,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error(e);
    }
  };

  const activeChild = children.find(c => c.id === activeChildId);

  return (
    <div className="space-y-8 pb-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Family</h1>
          <p className="text-gray-500">Track and grow with your little ones</p>
        </div>
        <button 
          onClick={() => setShowAddChild(true)}
          className="flex items-center gap-2 bg-white border border-orange-100 hover:border-orange-500 transition-all text-orange-500 font-semibold px-4 py-2 rounded-2xl shadow-sm"
        >
          <Plus size={20} />
          <span>Add Child</span>
        </button>
      </header>

      {/* Children Carousel */}
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
        {children.map((child) => (
          <button
            key={child.id}
            onClick={() => setActiveChildId(child.id)}
            className={cn(
              "flex-shrink-0 w-32 h-32 rounded-3xl flex flex-col items-center justify-center gap-3 transition-all border-2",
              activeChildId === child.id 
                ? "bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-200 scale-105" 
                : "bg-white border-gray-100 text-gray-400 hover:border-orange-200"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center",
              activeChildId === child.id ? "bg-white/20" : "bg-gray-50"
            )}>
              <Baby size={24} />
            </div>
            <span className="font-bold text-sm">{child.name}</span>
          </button>
        ))}
      </div>

      {showAddChild && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-6 rounded-3xl border border-orange-100 shadow-xl space-y-4"
        >
          <h3 className="text-lg font-bold">New Baby Profile</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input 
              type="text" 
              placeholder="Name" 
              className="p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
              value={newChildName}
              onChange={e => setNewChildName(e.target.value)}
            />
            <input 
              type="date" 
              className="p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
              value={newChildBirthDate}
              onChange={e => setNewChildBirthDate(e.target.value)}
            />
            <select 
              className="p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
              value={newChildGender}
              onChange={e => setNewChildGender(e.target.value as any)}
            >
              <option value="boy">Boy</option>
              <option value="girl">Girl</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowAddChild(false)} className="px-4 py-2 text-gray-500 font-medium">Cancel</button>
            <button onClick={handleAddChild} className="px-6 py-2 bg-orange-500 text-white rounded-xl font-bold shadow-lg shadow-orange-100">Create Profile</button>
          </div>
        </motion.div>
      )}

      {activeChild && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <div className="md:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp size={18} className="text-orange-500" />
                Quick Log
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => handleLogActivity('feeding', 'Bottle feeding/Nursing')}
                  className="p-4 bg-blue-50 text-blue-600 rounded-2xl flex flex-col items-center gap-2 hover:bg-blue-100 transition-all"
                >
                  <Coffee size={24} />
                  <span className="text-xs font-bold uppercase tracking-wide">Feeding</span>
                </button>
                <button 
                  onClick={() => handleLogActivity('sleep', 'Nap time/Sleeping')}
                  className="p-4 bg-purple-50 text-purple-600 rounded-2xl flex flex-col items-center gap-2 hover:bg-purple-100 transition-all"
                >
                  <Moon size={24} />
                  <span className="text-xs font-bold uppercase tracking-wide">Sleep</span>
                </button>
                <button 
                  onClick={() => handleLogActivity('mood', 'Happy and playful')}
                  className="p-4 bg-amber-50 text-amber-600 rounded-2xl flex flex-col items-center gap-2 hover:bg-amber-100 transition-all"
                >
                  <Smile size={24} />
                  <span className="text-xs font-bold uppercase tracking-wide">Mood</span>
                </button>
                <button 
                  onClick={() => handleLogActivity('other', 'General activity')}
                  className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl flex flex-col items-center gap-2 hover:bg-emerald-100 transition-all"
                >
                  <ActivityIcon size={24} />
                  <span className="text-xs font-bold uppercase tracking-wide">Other</span>
                </button>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Voice Log</p>
                  <p className="text-[10px] text-gray-400">Speak to log activity</p>
                </div>
                <VoiceInputButton 
                  size={24}
                  onTranscription={handleVoiceLogTranscription}
                  className="bg-orange-50 text-orange-500 hover:bg-orange-100"
                />
              </div>
            </div>

            <div 
              onClick={onSelectMentor}
              className="bg-gradient-to-br from-orange-500 to-amber-500 p-6 rounded-3xl text-white shadow-lg shadow-orange-100 cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-white/20 rounded-2xl">
                  <Coffee size={24} />
                </div>
                <ChevronRight className="group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="text-xl font-bold mb-1">Analyze Progress</h3>
              <p className="text-white/80 text-sm">Ask your mentor about recent activities and get advice.</p>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="md:col-span-2 space-y-4">
             <div className="flex items-center justify-between">
               <h3 className="font-bold text-gray-900">Recent Activities</h3>
               <div className="text-xs text-gray-400 flex items-center gap-1">
                 <Calendar size={12} />
                 <span>Latest first</span>
               </div>
             </div>
             
             <div className="space-y-3">
               {activities.length === 0 && (
                 <div className="bg-white/50 border-2 border-dashed border-gray-100 rounded-3xl p-10 text-center text-gray-400">
                    No activities logged baby yet.
                 </div>
               )}
               {activities.map((act) => (
                 <motion.div 
                   initial={{ opacity: 0, x: -10 }}
                   animate={{ opacity: 1, x: 0 }}
                   key={act.id} 
                   className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4"
                 >
                   <div className={cn(
                     "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                     act.type === 'feeding' ? "bg-blue-50 text-blue-500" :
                     act.type === 'sleep' ? "bg-purple-50 text-purple-500" :
                     act.type === 'mood' ? "bg-amber-50 text-amber-500" : "bg-emerald-50 text-emerald-500"
                   )}>
                     {act.type === 'feeding' && <Coffee size={18} />}
                     {act.type === 'sleep' && <Moon size={18} />}
                     {act.type === 'mood' && <Smile size={18} />}
                     {act.type === 'other' && <ActivityIcon size={18} />}
                   </div>
                   <div className="flex-1">
                     <p className="font-bold text-sm">{act.description}</p>
                     <p className="text-[10px] text-gray-400 uppercase tracking-wider">
                       {act.timestamp ? format(act.timestamp.toDate(), 'p') : 'Just now'}
                     </p>
                   </div>
                   <button 
                     onClick={async () => {
                       try {
                         await deleteDoc(doc(db, 'activities', act.id));
                       } catch (e) {
                         console.error(e);
                       }
                     }}
                     className="p-2 text-gray-300 hover:text-red-400 transition-colors"
                   >
                     <Trash2 size={16} />
                   </button>
                 </motion.div>
               ))}
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
