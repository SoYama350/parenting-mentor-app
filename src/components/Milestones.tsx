import React from 'react';
import { 
  Trophy, 
  CheckCircle2, 
  Circle, 
  Calendar,
  Sparkles,
  Baby,
  Plus,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, query, where, orderBy, updateDoc, doc, serverTimestamp, addDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { VoiceInputButton } from './VoiceInputButton';

interface MilestonesProps {
  activeChildId: string | null;
}

const Milestones: React.FC<MilestonesProps> = ({ activeChildId }) => {
  const [milestones, setMilestones] = React.useState<any[]>([]);
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState('');
  const [newDesc, setNewDesc] = React.useState('');

  React.useEffect(() => {
    if (!activeChildId) return;

    const q = query(
      collection(db, 'milestones'), 
      where('childId', '==', activeChildId), 
      where('parentId', '==', auth.currentUser?.uid),
      orderBy('order', 'asc')
    );
    const unsubscribe = onSnapshot(q, (sn) => {
      if (sn.empty) {
        seedMilestones(activeChildId);
      } else {
        setMilestones(sn.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    });

    return () => unsubscribe();
  }, [activeChildId]);

  const seedMilestones = async (childId: string) => {
    const defaults = [
      { title: "First Smile", description: "Around 6-8 weeks", order: 1 },
      { title: "Rolling over", description: "Around 4-6 months", order: 2 },
      { title: "Sitting without support", description: "Around 6-9 months", order: 3 },
      { title: "Crawling", description: "Around 7-10 months", order: 4 },
      { title: "First Words", description: "Around 12 months", order: 5 },
      { title: "First Steps", description: "Around 9-15 months", order: 6 },
    ];

    for (const m of defaults) {
      await addDoc(collection(db, 'milestones'), {
        ...m,
        childId,
        parentId: auth.currentUser?.uid,
        achieved: false,
        achievedDate: null,
        isCustom: false
      });
    }
  };

  const handleAddMilestone = async () => {
    if (!activeChildId || !newTitle.trim()) return;
    try {
      await addDoc(collection(db, 'milestones'), {
        childId: activeChildId,
        parentId: auth.currentUser?.uid,
        title: newTitle,
        description: newDesc || 'Special memory',
        achieved: false,
        achievedDate: null,
        order: milestones.length + 1,
        isCustom: true
      });
      setNewTitle('');
      setNewDesc('');
      setShowAddForm(false);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleMilestone = async (id: string, current: boolean) => {
    try {
      await updateDoc(doc(db, 'milestones', id), {
        achieved: !current,
        achievedDate: !current ? serverTimestamp() : null
      });
    } catch (e) {
      console.error(e);
    }
  };

  const deleteMilestone = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'milestones', id));
    } catch (e) {
      console.error(e);
    }
  };

  if (!activeChildId) {
    return (
      <div className="h-full flex items-center justify-center text-gray-400">
        Please select a child to view milestones.
      </div>
    );
  }

  const achievedCount = milestones.filter(m => m.achieved).length;

  return (
    <div className="space-y-6 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Baby Milestones</h1>
          <p className="text-gray-500">Celebrate the big wins and little smiles</p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 bg-white border border-orange-100 hover:border-orange-500 transition-all text-orange-500 font-semibold px-4 py-2 rounded-2xl shadow-sm"
        >
          <Plus size={20} />
          <span>Add Custom</span>
        </button>
      </header>

      {/* Progress Summary */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-500">
            <Trophy size={32} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Journey Progress</h3>
            <p className="text-sm text-gray-400">{achievedCount} of {milestones.length} milestones reached</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-3xl font-black text-orange-500">{Math.round((achievedCount / milestones.length) * 100) || 0}%</span>
        </div>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-6 rounded-3xl border border-orange-100 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Add Custom Milestone</h3>
              <div className="flex items-center gap-2">
                <VoiceInputButton onTranscription={(text) => setNewTitle(text)} />
                <span className="text-[10px] uppercase font-bold text-gray-300">Voice Input Available</span>
              </div>
            </div>
            <input 
              type="text" 
              placeholder="What happened? (e.g., First tooth!)" 
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 font-bold"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
            />
            <input 
              type="text" 
              placeholder="Brief description (optional)" 
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-orange-500"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowAddForm(false)} className="px-6 py-2 text-gray-500 font-medium hover:bg-gray-50 rounded-xl">Cancel</button>
              <button 
                onClick={handleAddMilestone}
                disabled={!newTitle.trim()}
                className="px-8 py-2 bg-orange-500 text-white rounded-xl font-bold shadow-lg shadow-orange-100 hover:bg-orange-600 disabled:opacity-50"
              >
                Add Milestone
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {milestones.map((m) => (
          <motion.div
            key={m.id}
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => toggleMilestone(m.id, m.achieved)}
            className={cn(
              "p-6 rounded-3xl border-2 transition-all cursor-pointer flex items-center gap-4 group relative overflow-hidden",
              m.achieved 
                ? "bg-green-50 border-green-200 text-green-900" 
                : "bg-white border-gray-100 text-gray-400 hover:border-orange-200 shadow-sm"
            )}
          >
            {m.achieved && (
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -right-4 -bottom-4 text-green-200 opacity-20"
              >
                <Trophy size={100} />
              </motion.div>
            )}
            
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform",
              m.achieved ? "bg-green-500 text-white scale-110 shadow-lg shadow-green-100" : "bg-gray-50 text-gray-300"
            )}>
              {m.achieved ? <Trophy size={24} /> : <Baby size={24} />}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold">{m.title}</h3>
                {m.isCustom && (
                  <span className="px-1.5 py-0.5 bg-orange-100 text-orange-600 rounded text-[8px] font-black uppercase tracking-tighter">Custom</span>
                )}
              </div>
              <p className="text-xs opacity-70">{m.description}</p>
              {m.achieved && m.achievedDate && (
                <div className="mt-2 flex items-center gap-1 text-[10px] uppercase font-bold tracking-widest bg-green-100 w-fit px-2 py-0.5 rounded text-green-700">
                  <Calendar size={10} />
                  <span>{format(m.achievedDate.toDate(), 'PP')}</span>
                </div>
              )}
            </div>
            
            <div className="flex flex-col items-end gap-2">
              {m.achieved ? (
                <CheckCircle2 size={24} className="text-green-500" />
              ) : (
                <Circle size={24} className="text-gray-200" />
              )}
              {m.isCustom && (
                <button 
                  onClick={(e) => deleteMilestone(e, m.id)}
                  className="p-1.5 text-gray-200 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="bg-amber-50 rounded-3xl p-6 border border-amber-100 items-start gap-4 hidden md:flex">
        <div className="p-3 bg-amber-500 text-white rounded-2xl">
          <Sparkles size={24} />
        </div>
        <div>
          <h4 className="font-bold text-amber-900">Development Insight</h4>
          <p className="text-sm text-amber-800 leading-relaxed mt-1">
            Every child develops at their own pace. These ranges are just generalizations. 
            If you're concerned about your child's development, consult with your pediatrician.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Milestones;

