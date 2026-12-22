import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import UpdateNotice from "./components/layout/UpdateNotice";
import LandingPage from "./components/pages/LandingPage";
import RedactFunnel from "./components/pages/RedactFunnel";
import ResultsRoute from "./components/pages/ResultsRoute";
import { trackPageView, trackEvent } from "./lib/analytics";
import { useRedactionFunnel } from "./hooks/useRedactionFunnel";

const AiPage = lazy(() => import("./components/pages/AiPage"));
const TeamsPage = lazy(() => import("./components/pages/TeamsPage"));
const HomeAssistantPage = lazy(() => import("./components/pages/HomeAssistantPage"));
const PrivacyPage = lazy(() => import("./components/pages/PrivacyPage"));
const ProfessionPage = lazy(() => import("./components/pages/ProfessionPage"));

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const isLanding = location.pathname === "/";
  const funnel = useRedactionFunnel();

  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);

  const startFunnel = () => {
    funnel.resetFunnel();
    trackEvent("funnel_started");
    navigate("/redact");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        isLanding={isLanding}
        onLogoClick={() => navigate("/")}
        onGetStarted={startFunnel}
      />
      <main className="flex-1">
        <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<LandingPage onGetStarted={startFunnel} />} />
          <Route path="/redact" element={<RedactFunnel funnel={funnel} />} />
          <Route path="/results" element={<ResultsRoute funnel={funnel} />} />
          <Route path="/ai" element={<AiPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/home-assistant" element={<HomeAssistantPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/for/:slug" element={<ProfessionPage />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <UpdateNotice fileOpen={funnel.uploadedFile !== null} />
    </div>
  );
}

export default App;
