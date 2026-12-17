import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./components/AdminLayout";
import { FacultyLayout } from "./components/FacultyLayout";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ReporterLayout } from "./components/ReporterLayout";
import { StudentLayout } from "./components/StudentLayout";
import { AuthProvider } from "./context/AuthProvider";
import { NotificationProvider } from "./context/NotificationProvider";
import { AboutPage } from "./pages/AboutPage";
import { AdminAnalyticsPage } from "./pages/AdminAnalyticsPage";
import { AdminAuditLogsPage } from "./pages/AdminAuditLogsPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AdminNotificationsPage } from "./pages/AdminNotificationsPage";
import { AdminProblemDetailsPage } from "./pages/AdminProblemDetailsPage";
import { AdminProblemsPage } from "./pages/AdminProblemsPage";
import { AdminProfilePage } from "./pages/AdminProfilePage";
import { AdminProjectsPage } from "./pages/AdminProjectsPage";
import { AdminReviewersPage } from "./pages/AdminReviewersPage";
import { AdminSubmissionsPage } from "./pages/AdminSubmissionsPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { CreateProjectPage } from "./pages/CreateProjectPage";
import { FacultyDashboard } from "./pages/FacultyDashboard";
import { FacultyMentorshipPage } from "./pages/FacultyMentorshipPage";
import { FacultyNotificationsPage } from "./pages/FacultyNotificationsPage";
import { FacultyProfilePage } from "./pages/FacultyProfilePage";
import { FacultyProjectDetailsPage } from "./pages/FacultyProjectDetailsPage";
import { FacultyProjectsPage } from "./pages/FacultyProjectsPage";
import { FacultyPublicProfilePage } from "./pages/FacultyPublicProfilePage";
import { FacultyReviewsPage } from "./pages/FacultyReviewsPage";
import { FacultyStudentsPage } from "./pages/FacultyStudentsPage";
import { FindFacultyPage } from "./pages/FindFacultyPage";
import { FindStudentsPage } from "./pages/FindStudentsPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProblemDetailsPage } from "./pages/ProblemDetailsPage";
import { ProblemsPage } from "./pages/ProblemsPage";
import { ProjectDetailsPage } from "./pages/ProjectDetailsPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ProjectWorkspacePage } from "./pages/ProjectWorkspacePage";
import { RegisterPage } from "./pages/RegisterPage";
import { ReporterDashboard } from "./pages/ReporterDashboard";
import { ReporterNotificationsPage } from "./pages/ReporterNotificationsPage";
import { ReporterProblemDetailsPage } from "./pages/ReporterProblemDetailsPage";
import { ReporterProblemsPage } from "./pages/ReporterProblemsPage";
import { ReporterProfilePage } from "./pages/ReporterProfilePage";
import { SavedProblemsPage } from "./pages/SavedProblemsPage";
import { SubmitProblemPage } from "./pages/SubmitProblemPage";
import { StudentDashboard } from "./pages/StudentDashboard";
import { StudentMentorshipPage } from "./pages/StudentMentorshipPage";
import { StudentNotificationsPage } from "./pages/StudentNotificationsPage";
import { StudentProblemDetailsPage } from "./pages/StudentProblemDetailsPage";
import { StudentProblemsPage } from "./pages/StudentProblemsPage";
import { StudentProfilePage } from "./pages/StudentProfilePage";
import { StudentProjectsPage } from "./pages/StudentProjectsPage";
import { StudentPublicProfilePage } from "./pages/StudentPublicProfilePage";
import { StudentTeamsPage } from "./pages/StudentTeamsPage";
import { TeamRequestsPage } from "./pages/TeamRequestsPage";
import { UnauthorizedPage } from "./pages/UnauthorizedPage";
import "./App.css";

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/problems" element={<ProblemsPage />} />
            <Route path="/problems/:id" element={<ProblemDetailsPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Dedicated Admin Control Center */}
          <Route element={<ProtectedRoute allowedRoles={["admin", "super_admin"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/problems" element={<AdminProblemsPage />} />
              <Route path="/admin/problems/:id" element={<AdminProblemDetailsPage />} />
              <Route path="/admin/projects" element={<AdminProjectsPage />} />
              <Route path="/admin/submissions" element={<AdminSubmissionsPage />} />
              <Route path="/admin/reviewers" element={<AdminReviewersPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
              <Route path="/admin/profile" element={<AdminProfilePage />} />
              <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
            </Route>
          </Route>

          {/* Dedicated Problem Reporter Portal */}
          <Route element={<ProtectedRoute allowedRoles={["reporter"]} />}>
            <Route element={<ReporterLayout />}>
              <Route path="/reporter/dashboard" element={<ReporterDashboard />} />
              <Route path="/reporter/problems/create" element={<SubmitProblemPage />} />
              <Route path="/reporter/problems" element={<ReporterProblemsPage />} />
              <Route path="/reporter/problems/:id" element={<ReporterProblemDetailsPage />} />
              <Route path="/reporter/profile" element={<ReporterProfilePage />} />
              <Route path="/reporter/notifications" element={<ReporterNotificationsPage />} />
            </Route>
          </Route>

          {/* Dedicated Faculty / Mentor Portal */}
          <Route element={<ProtectedRoute allowedRoles={["faculty"]} />}>
            <Route element={<FacultyLayout />}>
              <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
              <Route path="/faculty/mentorship" element={<FacultyMentorshipPage />} />
              <Route path="/faculty/students" element={<FacultyStudentsPage />} />
              <Route path="/faculty/projects" element={<FacultyProjectsPage />} />
              <Route path="/faculty/projects/:id" element={<FacultyProjectDetailsPage />} />
              <Route path="/faculty/reviews" element={<FacultyReviewsPage />} />
              <Route path="/faculty/profile" element={<FacultyProfilePage />} />
              <Route path="/faculty/notifications" element={<FacultyNotificationsPage />} />
            </Route>
          </Route>

          {/* Dedicated Student / Innovator Portal */}
          <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
            <Route element={<StudentLayout />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<StudentProfilePage />} />
              <Route path="/student/problems" element={<StudentProblemsPage />} />
              <Route path="/student/problems/:id" element={<StudentProblemDetailsPage />} />
              <Route path="/student/saved-problems" element={<SavedProblemsPage />} />
              <Route path="/student/projects" element={<StudentProjectsPage />} />
              <Route path="/student/projects/create" element={<CreateProjectPage />} />
              <Route path="/student/projects/:id" element={<ProjectWorkspacePage />} />
              <Route path="/student/team" element={<StudentTeamsPage />} />
              <Route path="/student/team/requests" element={<TeamRequestsPage />} />
              <Route path="/student/team/:id" element={<StudentTeamsPage />} />
              <Route path="/student/students" element={<FindStudentsPage />} />
              <Route path="/student/students/:id" element={<StudentPublicProfilePage />} />
              <Route path="/student/faculty" element={<FindFacultyPage />} />
              <Route path="/student/faculty/:id" element={<FacultyPublicProfilePage />} />
              <Route path="/student/mentorship" element={<StudentMentorshipPage />} />
              <Route path="/student/notifications" element={<StudentNotificationsPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
