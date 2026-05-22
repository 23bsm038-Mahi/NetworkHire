import { createBrowserRouter, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AppLayout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";

const LandingPage = lazy(() => import("./pages/LandingPage").then((module) => ({ default: module.LandingPage })));
const AuthPage = lazy(() => import("./pages/AuthPage").then((module) => ({ default: module.AuthPage })));
const FeedPage = lazy(() => import("./pages/FeedPage").then((module) => ({ default: module.FeedPage })));
const JobsPage = lazy(() => import("./pages/JobsPage").then((module) => ({ default: module.JobsPage })));
const ProfilePage = lazy(() => import("./pages/ProfilePage").then((module) => ({ default: module.ProfilePage })));
const SearchPage = lazy(() => import("./pages/SearchPage").then((module) => ({ default: module.SearchPage })));
const WorkspacePages = {
  Applications: lazy(() => import("./pages/WorkspacePages").then((module) => ({ default: module.ApplicationsPage }))),
  Messages: lazy(() => import("./pages/WorkspacePages").then((module) => ({ default: module.MessagesPage }))),
  Network: lazy(() => import("./pages/WorkspacePages").then((module) => ({ default: module.NetworkPage }))),
  Notifications: lazy(() => import("./pages/WorkspacePages").then((module) => ({ default: module.NotificationsPage }))),
  Reset: lazy(() => import("./pages/WorkspacePages").then((module) => ({ default: module.ResetPage })))
};
const DashboardPages = {
  Admin: lazy(() => import("./pages/DashboardPages").then((module) => ({ default: module.AdminDashboard }))),
  Ai: lazy(() => import("./pages/DashboardPages").then((module) => ({ default: module.AiStudioPage }))),
  Developer: lazy(() => import("./pages/DashboardPages").then((module) => ({ default: module.DeveloperDashboard }))),
  Recruiter: lazy(() => import("./pages/DashboardPages").then((module) => ({ default: module.RecruiterDashboard })))
};

const page = (element) => <Suspense fallback={<div className="surface rounded-lg p-5">Loading...</div>}>{element}</Suspense>;

export const router = createBrowserRouter([
  { path: "/", element: page(<LandingPage />) },
  { path: "/auth", element: page(<AuthPage />) },
  { path: "/reset-password", element: page(<WorkspacePages.Reset />) },
  { path: "/verify-email", element: page(<WorkspacePages.Reset verify />) },
  {
    element: <AppLayout />,
    children: [
      { path: "/jobs", element: page(<JobsPage />) },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/feed", element: page(<FeedPage />) },
          { path: "/profile", element: page(<ProfilePage />) },
          { path: "/messages", element: page(<WorkspacePages.Messages />) },
          { path: "/notifications", element: page(<WorkspacePages.Notifications />) },
          { path: "/applications", element: page(<WorkspacePages.Applications />) },
          { path: "/network", element: page(<WorkspacePages.Network />) },
          { path: "/search", element: page(<SearchPage />) },
          { path: "/dashboard", element: page(<DashboardPages.Developer />) },
          { path: "/ai", element: page(<DashboardPages.Ai />) }
        ]
      },
      {
        element: <ProtectedRoute roles={["recruiter", "admin"]} />,
        children: [{ path: "/recruiter", element: page(<DashboardPages.Recruiter />) }]
      },
      {
        element: <ProtectedRoute roles={["admin"]} />,
        children: [{ path: "/admin", element: page(<DashboardPages.Admin />) }]
      }
    ]
  },
  { path: "*", element: <Navigate to="/" replace /> }
]);
