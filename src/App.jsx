import { Route, Routes, Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import AppLayout from './components/layout/AppLayout';
import Toaster from './components/Toaster';
import EmptyState from './components/EmptyState';
import RequireAuth from './components/RequireAuth';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import TicketDetail from './pages/TicketDetail';
import KnowledgeBase from './pages/KnowledgeBase';
import Team from './pages/Team';
import Feedback from './pages/Feedback';
import Profile from './pages/Profile';

function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24">
      <EmptyState
        icon={Compass}
        title="This page took a wrong turn"
        text="We couldn't find what you were looking for. Your tickets are safe and sound back in the inbox."
        action={<Link to="/app/inbox" className="btn-primary">Back to inbox</Link>}
      />
    </div>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="inbox" element={<Inbox />} />
          <Route path="inbox/:ticketId" element={<TicketDetail />} />
          <Route path="knowledge" element={<KnowledgeBase />} />
          <Route path="team" element={<Team />} />
          <Route path="feedback" element={<Feedback />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </>
  );
}
