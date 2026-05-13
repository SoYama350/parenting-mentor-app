import React from 'react';
import { 
  MessageCircle, 
  Heart, 
  Share2, 
  Plus,
  Search,
  User as UserIcon,
  Tag
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { VoiceInputButton } from './VoiceInputButton';

const Forum: React.FC = () => {
  const [posts, setPosts] = React.useState<any[]>([]);
  const [showCreate, setShowCreate] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState('');
  const [newContent, setNewContent] = React.useState('');
  const [searchTerm, setSearchTerm] = React.useState('');

  React.useEffect(() => {
    const q = query(collection(db, 'forum_posts'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (sn) => {
      setPosts(sn.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleCreatePost = async () => {
    if (!auth.currentUser || !newTitle || !newContent) return;

    try {
      await addDoc(collection(db, 'forum_posts'), {
        authorId: auth.currentUser.uid,
        authorName: auth.currentUser.displayName || 'Anonymous Parent',
        title: newTitle,
        content: newContent,
        timestamp: serverTimestamp(),
        likes: 0,
        comments: 0,
        tags: ['General']
      });
      setShowCreate(false);
      setNewTitle('');
      setNewContent('');
    } catch (e) {
      console.error(e);
    }
  };

  const filteredPosts = posts.filter(p => 
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Community Forum</h1>
          <p className="text-gray-500">Shared experiences from parents like you</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-orange-500 text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-orange-100 hover:bg-orange-600 transition-all"
        >
          <Plus size={20} />
          <span>New Post</span>
        </button>
      </header>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input 
          type="text" 
          placeholder="Search topics, questions, advice..."
          className="w-full bg-white border border-gray-100 rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-orange-500 transition-all shadow-sm"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-6 rounded-3xl border border-orange-100 shadow-xl space-y-4"
          >
            <input 
              type="text" 
              placeholder="Topic Title (e.g. Sleep Training Tips)" 
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 font-bold"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
            />
            <div className="relative">
              <textarea 
                placeholder="What's on your mind? Share your story or ask a question..." 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 min-h-[150px] resize-none"
                value={newContent}
                onChange={e => setNewContent(e.target.value)}
              />
              <div className="absolute right-3 bottom-3">
                <VoiceInputButton 
                  onTranscription={(text) => setNewContent(prev => prev + (prev ? ' ' : '') + text)} 
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowCreate(false)} className="px-6 py-2 text-gray-500 font-medium hover:bg-gray-50 rounded-xl transition-all">Cancel</button>
              <button 
                onClick={handleCreatePost}
                disabled={!newTitle.trim() || !newContent.trim()}
                className="px-8 py-2 bg-orange-500 text-white rounded-xl font-bold shadow-lg shadow-orange-100 hover:bg-orange-600 disabled:opacity-50 transition-all"
              >
                Post to Community
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {filteredPosts.map((post) => (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            key={post.id} 
            className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:border-orange-200 transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
                <UserIcon size={20} />
              </div>
              <div>
                <p className="font-bold text-sm text-gray-900">{post.authorName}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">
                  {post.timestamp ? format(post.timestamp.toDate(), 'PP p') : 'Just now'}
                </p>
              </div>
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-orange-500 transition-colors">{post.title}</h3>
            <p className="text-gray-600 text-sm line-clamp-3 mb-6 leading-relaxed">{post.content}</p>

            <div className="flex items-center justify-between pt-4 border-t border-gray-50">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors">
                  <Heart size={16} />
                  <span>{post.likes}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-500 transition-colors">
                  <MessageCircle size={16} />
                  <span>{post.comments}</span>
                </div>
              </div>
              <div className="flex gap-2">
                {post.tags?.map((tag: string) => (
                  <span key={tag} className="flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-500 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                    <Tag size={10} />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Forum;
