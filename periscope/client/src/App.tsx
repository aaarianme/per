import { Routes, Route } from "react-router-dom";
import { Header } from "./components/Header";
import { Nav } from "./components/Nav";
import { DailyBriefPage } from "./pages/DailyBrief";
import { CompaniesPage } from "./pages/Companies";
import { CompanyDetailPage } from "./pages/CompanyDetail";
import { WarRoomPage } from "./pages/WarRoom";
import { ActionsPage } from "./pages/Actions";
import { TimelinePage } from "./pages/Timeline";
import { DiffViewerPage } from "./pages/DiffViewer";
import { RadarPage } from "./pages/Radar";

export default function App() {
  return (
    <div className="flex h-full flex-col bg-room">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Nav />
        <main className="min-w-0 flex-1 overflow-y-auto" data-testid="main-content">
          <div className="mx-auto max-w-6xl p-4 md:p-6">
            <Routes>
              <Route path="/" element={<DailyBriefPage />} />
              <Route path="/radar" element={<RadarPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/companies/:id" element={<CompanyDetailPage />} />
              <Route path="/warroom" element={<WarRoomPage />} />
              <Route path="/actions" element={<ActionsPage />} />
              <Route path="/timeline" element={<TimelinePage />} />
              <Route path="/diff" element={<DiffViewerPage />} />
              <Route path="*" element={<DailyBriefPage />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}
