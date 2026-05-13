export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: string;
}

export interface Child {
  id: string;
  parentId: string;
  name: string;
  birthDate: string;
  gender: 'boy' | 'girl' | 'other';
  createdAt: string;
}

export interface Activity {
  id: string;
  childId: string;
  type: 'sleep' | 'feeding' | 'mood' | 'milestone' | 'other';
  description: string;
  timestamp: string;
}

export interface Advice {
  id: string;
  childId: string;
  userId: string;
  query: string;
  response: string;
  timestamp: string;
  type: 'daily' | 'problem';
}

export interface ForumPost {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  timestamp: string;
  tags: string[];
}

export interface ForumComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  content: string;
  timestamp: string;
}
