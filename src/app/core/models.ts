export type Role = 'Student' | 'Instructor' | 'Admin';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  category: string;
  coverColor: string;
  instructorName: string;
  lessonCount: number;
  enrollmentCount: number;
  isEnrolled: boolean;
  progress: number;
}

export interface Lesson {
  id: number;
  title: string;
  content: string;
  videoUrl: string | null;
  sortOrder: number;
  durationMinutes: number;
  isCompleted: boolean;
}

export interface Assignment {
  id: number;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
  myScore: number | null;
  hasSubmitted: boolean;
}

export interface QuizSummary {
  id: number;
  title: string;
  description: string;
  questionCount: number;
  attemptCount: number;
  bestScore: number | null;
}

export interface CourseDetail {
  id: number;
  title: string;
  description: string;
  category: string;
  coverColor: string;
  instructorName: string;
  isEnrolled: boolean;
  progress: number;
  lessons: Lesson[];
  assignments: Assignment[];
  quizzes: QuizSummary[];
}

export interface QuizQuestion {
  id: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  points: number;
}

export interface QuizDetail {
  id: number;
  title: string;
  description: string;
  questions: QuizQuestion[];
}

export interface QuizResult {
  id: number;
  quizTitle: string;
  studentName: string;
  score: number;
  maxScore: number;
  completedAt: string;
}

export interface Submission {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  studentName: string;
  content: string;
  submittedAt: string;
  score: number | null;
  feedback: string | null;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  targetRole: string;
  authorName: string;
  createdAt: string;
}

export interface Dashboard {
  role: Role;
  fullName: string;
  courseCount: number;
  enrollmentCount: number;
  assignmentCount: number;
  pendingSubmissionCount: number;
  announcementCount: number;
  averageProgress: number;
  recentCourses: Course[];
  announcements: Announcement[];
}

export interface MessageResponse {
  message: string;
}
