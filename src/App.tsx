import { lazy, Suspense, useCallback, useEffect, useRef } from "react";
import { Navigate, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import UpdateNotice from "./components/layout/UpdateNotice";
import LandingPage from "./components/pages/LandingPage";
import RedactFunnel from "./components/pages/RedactFunnel";
import ResultsRoute from "./components/pages/ResultsRoute";
import { trackPageView, trackEvent } from "./lib/analytics";
import { useRedactionFunnel } from "./hooks/useRedactionFunnel";
import { useRouteMeta } from "./hooks/useRouteMeta";
import { langOf, localPath } from "./lib/i18n";
import type { RedactionOptions, UploadedFile } from "./types";

const ToolPage = lazy(() => import("./components/pages/ToolPage"));
const GuidePage = lazy(() => import("./components/pages/GuidePage"));
const NotFoundPage = lazy(() => import("./components/pages/NotFoundPage"));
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

  // Before the page view, which reports the title.
  useRouteMeta(location.pathname);

  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);

  const startFunnel = () => {
    funnel.resetFunnel();
    trackEvent("funnel_started");
    navigate("/redact");
  };

  // The funnel's functions are new on every render; the ref lets the dropzone keep one callback.
  const openFile = useRef<(file: UploadedFile, options: RedactionOptions) => void>(undefined);
  useEffect(() => {
    openFile.current = (file, options) => {
      funnel.resetFunnel();
      funnel.setOptions(options);
      funnel.handleFileSelected(file);
      trackEvent("funnel_started", { source: location.pathname });
      navigate(localPath(langOf(location.pathname), "/redact"));
    };
  });
  const startWithFile = useCallback(
    (file: UploadedFile, options: RedactionOptions) => openFile.current?.(file, options),
    []
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        isLanding={isLanding}
        onLogoClick={() => navigate(langOf(location.pathname) === "de" ? "/de/redact" : "/")}
        onGetStarted={startFunnel}
      />
      <main className="flex-1">
        {/* As tall as the screen, so the footer doesn't jump when the page arrives. */}
        <Suspense fallback={<div className="min-h-screen" />}>
        <Routes>
          <Route path="/" element={<LandingPage onGetStarted={startFunnel} />} />
          <Route path="/redact" element={<RedactFunnel funnel={funnel} />} />
          <Route path="/results" element={<ResultsRoute funnel={funnel} />} />
          <Route path="/de" element={<Navigate to="/de/pdf-schwaerzen" replace />} />
          <Route path="/de/redact" element={<RedactFunnel funnel={funnel} />} />
          <Route path="/de/results" element={<ResultsRoute funnel={funnel} />} />
          <Route path="/redact-pdf" element={<ToolPage slug="redact-pdf" onFile={startWithFile} />} />
          <Route path="/redact-bank-statement" element={<ToolPage slug="redact-bank-statement" onFile={startWithFile} />} />
          <Route path="/redact-word-document" element={<ToolPage slug="redact-word-document" onFile={startWithFile} />} />
          <Route path="/de/pdf-schwaerzen" element={<ToolPage slug="de/pdf-schwaerzen" onFile={startWithFile} />} />
          <Route path="/de/kontoauszug-schwaerzen" element={<ToolPage slug="de/kontoauszug-schwaerzen" onFile={startWithFile} />} />
          <Route path="/guides/:slug" element={<GuidePage onFile={startWithFile} />} />
          <Route path="/ai" element={<AiPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/home-assistant" element={<HomeAssistantPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/for/:slug" element={<ProfessionPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <UpdateNotice fileOpen={funnel.uploadedFile !== null} />
    </div>
  );
}

export default App;
