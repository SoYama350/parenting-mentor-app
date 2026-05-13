/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Mentor from './components/Mentor';
import Forum from './components/Forum';
import Milestones from './components/Milestones';
import { onSnapshot, query, collection, where } from 'firebase/firestore';
import { db, auth } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function App() {
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [children, setChildren] = React.useState<any[]>([]);
  const [user, setUser] = React.useState<any>(null);

  React.useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribeAuth();
  }, []);

  React.useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'children'), where('parentId', '==', user.uid));
    const unsubscribeChildren = onSnapshot(q, (sn) => {
      setChildren(sn.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsubscribeChildren();
  }, [user]);

  const activeChild = children[0] || null;

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && (
        <Dashboard onSelectMentor={() => setActiveTab('mentor')} />
      )}
      {activeTab === 'mentor' && (
        <Mentor activeChild={activeChild} />
      )}
      {activeTab === 'milestones' && (
        <Milestones activeChildId={activeChild?.id || null} />
      )}
      {activeTab === 'forum' && (
        <Forum />
      )}
    </Layout>
  );
}
