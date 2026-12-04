/* eslint-disable react-refresh/only-export-components */
import { Suspense, lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import {
  AdminRoute,
  ProtectedRoute,
  PublicOnlyRoute,
} from '@/components/navigation/RouteGuards';
import { RouteFallback } from '@/components/feedback/RouteFallback';

const HomePage = lazy(() =>
  import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage }))
);
const AboutPage = lazy(() =>
  import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const SyllabusPage = lazy(() =>
  import('@/pages/public/SyllabusPage').then((m) => ({ default: m.SyllabusPage }))
);
const ExamPatternPage = lazy(() =>
  import('@/pages/public/ExamPatternPage').then((m) => ({ default: m.ExamPatternPage }))
);
const PricingPage = lazy(() =>
  import('@/pages/public/PricingPage').then((m) => ({ default: m.PricingPage }))
);
const FaqPage = lazy(() =>
  import('@/pages/public/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const TermsPage = lazy(() =>
  import('@/pages/public/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('@/pages/public/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);
const MockTestsPage = lazy(() =>
  import('@/pages/student/MockTestsPage').then((m) => ({ default: m.MockTestsPage }))
);
const PracticeCentrePage = lazy(() =>
  import('@/pages/student/PracticeCentrePage').then((m) => ({ default: m.PracticeCentrePage }))
);
const HistoryPage = lazy(() =>
  import('@/pages/student/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const ResultDetailPage = lazy(() =>
  import('@/pages/student/ResultDetailPage').then((m) => ({ default: m.ResultDetailPage }))
);
const StudentAnalyticsPage = lazy(() =>
  import('@/pages/student/StudentAnalyticsPage').then((m) => ({ default: m.StudentAnalyticsPage }))
);
const SubscriptionPage = lazy(() =>
  import('@/pages/student/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage }))
);
const ProfilePage = lazy(() =>
  import('@/pages/student/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/student/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const ExamRunnerPage = lazy(() =>
  import('@/pages/exam/ExamRunnerPage').then((m) => ({ default: m.ExamRunnerPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminQuestionsPage = lazy(() =>
  import('@/pages/admin/AdminQuestionsPage').then((m) => ({ default: m.AdminQuestionsPage }))
);
const AdminQuestionFormPage = lazy(() =>
  import('@/pages/admin/AdminQuestionFormPage').then((m) => ({ default: m.AdminQuestionFormPage }))
);
const AdminSubjectsPage = lazy(() =>
  import('@/pages/admin/AdminSubjectsPage').then((m) => ({ default: m.AdminSubjectsPage }))
);
const AdminTopicsPage = lazy(() =>
  import('@/pages/admin/AdminTopicsPage').then((m) => ({ default: m.AdminTopicsPage }))
);
const AdminTestsPage = lazy(() =>
  import('@/pages/admin/AdminTestsPage').then((m) => ({ default: m.AdminTestsPage }))
);
const AdminCreateTestPage = lazy(() =>
  import('@/pages/admin/AdminCreateTestPage').then((m) => ({ default: m.AdminCreateTestPage }))
);
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage }))
);
const AdminSubscriptionsPage = lazy(() =>
  import('@/pages/admin/AdminSubscriptionsPage').then((m) => ({ default: m.AdminSubscriptionsPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('@/pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function withSuspense(element: React.ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: withSuspense(<HomePage />) },
      { path: 'about', element: withSuspense(<AboutPage />) },
      { path: 'syllabus', element: withSuspense(<SyllabusPage />) },
      { path: 'exam-pattern', element: withSuspense(<ExamPatternPage />) },
      { path: 'pricing', element: withSuspense(<PricingPage />) },
      { path: 'faq', element: withSuspense(<FaqPage />) },
      { path: 'contact', element: withSuspense(<ContactPage />) },
      { path: 'terms', element: withSuspense(<TermsPage />) },
      { path: 'privacy', element: withSuspense(<PrivacyPage />) },
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: 'login', element: withSuspense(<LoginPage />) },
          { path: 'register', element: withSuspense(<RegisterPage />) },
          { path: 'forgot-password', element: withSuspense(<ForgotPasswordPage />) },
        ],
      },
      { path: 'reset-password', element: withSuspense(<ResetPasswordPage />) },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
  {
    path: '/dashboard',
    element: <ProtectedRoute />,
    children: [
      {
        element: <StudentLayout />,
        children: [
          { index: true, element: withSuspense(<StudentDashboardPage />) },
          { path: 'mock-tests', element: withSuspense(<MockTestsPage />) },
          { path: 'practice', element: withSuspense(<PracticeCentrePage />) },
          { path: 'practice/:subjectSlug', element: withSuspense(<PracticeCentrePage />) },
          { path: 'history', element: withSuspense(<HistoryPage />) },
          { path: 'results/:attemptId', element: withSuspense(<ResultDetailPage />) },
          { path: 'analytics', element: withSuspense(<StudentAnalyticsPage />) },
          { path: 'subscription', element: withSuspense(<SubscriptionPage />) },
          { path: 'profile', element: withSuspense(<ProfilePage />) },
          { path: 'settings', element: withSuspense(<SettingsPage />) },
        ],
      },
    ],
  },
  {
    path: '/exam/:attemptId',
    element: <ProtectedRoute />,
    children: [{ index: true, element: withSuspense(<ExamRunnerPage />) }],
  },
  {
    path: '/admin',
    element: <AdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: withSuspense(<AdminDashboardPage />) },
          { path: 'questions', element: withSuspense(<AdminQuestionsPage />) },
          { path: 'questions/create', element: withSuspense(<AdminQuestionFormPage />) },
          { path: 'questions/:id/edit', element: withSuspense(<AdminQuestionFormPage />) },
          { path: 'subjects', element: withSuspense(<AdminSubjectsPage />) },
          { path: 'topics', element: withSuspense(<AdminTopicsPage />) },
          { path: 'tests', element: withSuspense(<AdminTestsPage />) },
          { path: 'tests/create', element: withSuspense(<AdminCreateTestPage />) },
          { path: 'students', element: withSuspense(<AdminStudentsPage />) },
          { path: 'subscriptions', element: withSuspense(<AdminSubscriptionsPage />) },
          { path: 'payments', element: withSuspense(<AdminPaymentsPage />) },
          { path: 'analytics', element: withSuspense(<AdminAnalyticsPage />) },
          { path: 'audit-logs', element: withSuspense(<AdminAuditLogsPage />) },
          { path: 'settings', element: withSuspense(<AdminSettingsPage />) },
        ],
      },
    ],
  },
]);
