import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { matchRoutes, Navigate, useLocation, useNavigate, useNavigationType } from 'react-router';
import AspirasiForm from './components/AspirasiForm';
import AuthPage from './components/AuthPage';
import DashboardWorkspace from './components/DashboardWorkspace';
import LandingPage from './components/LandingPage';
import TopProgressBar from './components/TopProgressBar';
import { observeAuthState, logoutFirebaseUser } from './services/authService';
import { loadApplicationConfig, loadDemoDataset } from './services/firestoreService';

const MENU_TITLES = {
  overview: 'Overview',
  dataset: 'Explorer Dataset',
  proportion: 'Estimasi Proporsi (CI)',
  chisquare: 'Uji Independensi Chi-Square',
  regression: 'Prediksi Tren (Regresi)',
  poisson: 'Peluang Lonjakan (Poisson)',
};

const PAGE_PATHS = {
  landing: '/',
  aspiration: '/aspirasi',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
};

const PAGE_ROUTES = Object.entries(PAGE_PATHS).map(([id, path]) => ({ id, path }));
const TAB_ORDER = Object.keys(MENU_TITLES);

function pageUrl(page, tab = 'overview') {
  const path = PAGE_PATHS[page];
  return tab === 'overview' ? path : `${path}?tab=${tab}`;
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const view = matchRoutes(PAGE_ROUTES, location)?.[0].route.id;
  const isAuthPage = view === 'login' || view === 'signup';
  const requestedTab = new URLSearchParams(location.search).get('tab');
  const activeTab = Object.hasOwn(MENU_TITLES, requestedTab) ? requestedTab : 'overview';

  const [authUser, setAuthUser] = useState(undefined);

  const [applicationConfig, setApplicationConfig] = useState(null);
  const [configError, setConfigError] = useState(null);
  const [demoDataset, setDemoDataset] = useState(null);
  const [demoError, setDemoError] = useState(null);
  const [motion, setMotion] = useState(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  const viewTransitionRef = useRef(null);

  const skipIOSViewTransition = useCallback(() => {
    viewTransitionRef.current?.skipTransition();
    viewTransitionRef.current = null;
    delete document.documentElement.dataset.iosTransitionScope;
    delete document.documentElement.dataset.iosTransitionDirection;
  }, []);

  useEffect(() => {
    let currentUid;
    const unsubscribeAuth = observeAuthState((user) => {
      if (currentUid && currentUid !== user?.uid) {
        skipIOSViewTransition();
        setIsDrawerOpen(false);
      }
      currentUid = user?.uid;
      setAuthUser(user);
    });
    const handleHistoryChange = () => {
      skipIOSViewTransition();
      setIsDrawerOpen(false);
    };
    window.addEventListener('popstate', handleHistoryChange);
    let cancelled = false;

    loadApplicationConfig()
      .then((config) => {
        if (!cancelled) setApplicationConfig(config);
      })
      .catch((error) => {
        if (cancelled) return;
        const message = error?.message || 'Konfigurasi aplikasi gagal dimuat dari Firebase.';
        setConfigError(message);
        setNotification({
          type: 'error',
          title: 'Firebase belum siap',
          details: [message],
        });
      });

    loadDemoDataset()
      .then((dataset) => {
        if (!cancelled) setDemoDataset(dataset);
      })
      .catch((error) => {
        if (cancelled) return;
        const message = error?.message || 'Dataset demo gagal dimuat dari Firestore.';
        setDemoError(message);
        setNotification((current) => current ?? {
          type: 'error',
          title: 'Pratinjau dataset demo belum dapat dimuat',
          details: [message],
        });
      });

    return () => {
      cancelled = true;
      unsubscribeAuth();
      window.removeEventListener('popstate', handleHistoryChange);
      skipIOSViewTransition();
    };
  }, [skipIOSViewTransition]);

  const runIOSViewTransition = useCallback((scope, direction, update) => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const canUseViewTransition =
      typeof document.startViewTransition === 'function' && !reducedMotion;
    const startingUrl = window.location.href;

    skipIOSViewTransition();

    if (!canUseViewTransition) {
      flushSync(() => update(!reducedMotion));
      return;
    }

    document.documentElement.dataset.iosTransitionScope = scope;
    document.documentElement.dataset.iosTransitionDirection = direction;

    const transition = document.startViewTransition(() => {
      if (viewTransitionRef.current !== transition || window.location.href !== startingUrl) return;
      flushSync(() => update(false));
    });
    viewTransitionRef.current = transition;

    // Browser Back and Forward can cancel a transition before it is ready.
    transition.ready.catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => {
        if (viewTransitionRef.current !== transition) return;
        delete document.documentElement.dataset.iosTransitionScope;
        delete document.documentElement.dataset.iosTransitionDirection;
        viewTransitionRef.current = null;
      });
  }, [skipIOSViewTransition]);

  const transitionToView = useCallback((nextView, { tab, replace = false } = {}) => {
    const direction = nextView === 'landing' || (view === 'signup' && nextView === 'login')
      ? 'back'
      : 'forward';

    runIOSViewTransition('page', direction, (useFallback) => {
      setMotion({ scope: 'page', direction, fallback: useFallback });
      setIsDrawerOpen(false);
      navigate(pageUrl(nextView, tab), { replace });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
  }, [view, navigate, runIOSViewTransition]);

  useEffect(() => {
    if (!isAuthPage || !authUser) return;

    const frame = requestAnimationFrame(() => {
      transitionToView('dashboard', { tab: activeTab, replace: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [isAuthPage, authUser, activeTab, transitionToView]);

  const handleSelectTab = (tabId) => {
    if (tabId === activeTab || !Object.hasOwn(MENU_TITLES, tabId)) return;
    const direction =
      TAB_ORDER.indexOf(tabId) > TAB_ORDER.indexOf(activeTab) ? 'forward' : 'back';

    runIOSViewTransition('tab', direction, (useFallback) => {
      setMotion({ scope: 'tab', direction, fallback: useFallback });
      navigate(pageUrl('dashboard', tabId), { replace: true });
    });
  };

  const handleOpenAspirationForm = () => {
    if (configError) {
      setNotification({
        type: 'error',
        title: 'Formulir aspirasi belum dapat dibuka',
        details: [configError],
      });
      return;
    }
    transitionToView('aspiration');
  };

  const handleOpenDashboard = (tabId = 'overview') => {
    if (authUser && configError) {
      setNotification({
        type: 'error',
        title: 'Dashboard belum dapat dibuka',
        details: [configError],
      });
      return;
    }
    transitionToView(authUser ? 'dashboard' : 'login', { tab: tabId });
  };

  const handleLogout = async () => {
    skipIOSViewTransition();
    setIsSigningOut(true);
    try {
      await logoutFirebaseUser();
      if (window.location.pathname === location.pathname) {
        setMotion(null);
        navigate(PAGE_PATHS.landing, { replace: true });
        window.scrollTo(0, 0);
      }
    } finally {
      setIsSigningOut(false);
    }
  };

  const useFallbackMotion = motion?.fallback && navigationType !== 'POP';
  const pageAnimationClass = useFallbackMotion && motion.scope === 'page'
    ? `animate-ios-page-${motion.direction}`
    : '';
  const tabAnimationClass = useFallbackMotion && motion.scope === 'tab'
    ? `animate-ios-tab-${motion.direction}`
    : '';

  const isConfigLoading = !applicationConfig && !configError;
  const isLandingLoading = view === 'landing' && (isConfigLoading || (!demoDataset && !demoError));
  let routeLoadingMessage = null;
  if (view === 'dashboard' && isSigningOut) {
    routeLoadingMessage = 'Mengakhiri sesi...';
  } else if ((view === 'dashboard' || isAuthPage) && authUser === undefined) {
    routeLoadingMessage = 'Memverifikasi sesi...';
  } else if (isConfigLoading && (view === 'aspiration' || (view === 'dashboard' && authUser))) {
    routeLoadingMessage = 'Memuat konfigurasi dari Firebase...';
  }

  let redirectTo = null;
  if (!view || (configError && (view === 'aspiration' || (view === 'dashboard' && authUser)))) {
    redirectTo = PAGE_PATHS.landing;
  } else if (view === 'dashboard' && authUser === null && !isSigningOut) {
    redirectTo = pageUrl('login', activeTab);
  }

  return (
    <>
      {redirectTo && <Navigate to={redirectTo} replace />}

      <TopProgressBar
        active={Boolean(routeLoadingMessage) || isLandingLoading}
        message={routeLoadingMessage}
      />

      {view === 'landing' && (
        <div
          key="landing"
          className={`ios-page ${pageAnimationClass}`}
        >
          <LandingPage
            dataset={demoDataset?.rows}
            notification={notification}
            onDismissNotification={() => setNotification(null)}
            onOpenDashboard={handleOpenDashboard}
            onOpenAspirationForm={handleOpenAspirationForm}
          />
        </div>
      )}

      {view === 'aspiration' && applicationConfig && (
        <div
          key="aspiration"
          className={`ios-page ${pageAnimationClass}`}
        >
          <AspirasiForm
            analysisConfig={applicationConfig.analysisConfig}
            csvTemplate={applicationConfig.csvTemplate}
            onBackToLanding={() => transitionToView('landing')}
          />
        </div>
      )}

      {isAuthPage && (
        <div
          key={view}
          className={`ios-page ${pageAnimationClass}`}
        >
          <AuthPage
            isSignup={view === 'signup'}
            isSessionReady={authUser === null}
            onBackToLanding={() => transitionToView('landing')}
            onSwitchForm={() => transitionToView(view === 'signup' ? 'login' : 'signup', {
              tab: activeTab,
              replace: true,
            })}
          />
        </div>
      )}

      {/* Retain analysis across routes within one Firebase session. */}
      {authUser && applicationConfig && (
        <DashboardWorkspace
          key={authUser.uid}
          visible={view === 'dashboard' && !isSigningOut}
          authUser={authUser}
          activeTab={activeTab}
          menuTitle={MENU_TITLES[activeTab]}
          applicationConfig={applicationConfig}
          demoDataset={demoDataset}
          demoError={demoError}
          pageAnimationClass={pageAnimationClass}
          tabAnimationClass={tabAnimationClass}
          onSelectTab={handleSelectTab}
          onBackToLanding={() => transitionToView('landing')}
          onLogout={handleLogout}
          isDrawerOpen={isDrawerOpen}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          onCloseDrawer={() => setIsDrawerOpen(false)}
        />
      )}
    </>
  );
}

export default App;
