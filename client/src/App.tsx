import { lazy, Suspense } from 'react';
import {
  createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider,
} from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import theme from './theme';
import { AuthProvider } from './context/AuthContext';
import { AuthGuard } from './layout/AuthGuard';
import { AdminGuard } from './layout/AdminGuard';
import { ModuleGuard } from './layout/ModuleGuard';
import { AppLayout } from './layout/AppLayout';
import { ToastProvider } from './components/toast/ToastProvider';
import { DeploymentRefresh } from './components/deploymentRefresh/DeploymentRefresh';
import { ChunkErrorBoundary } from './components/chunkErrorBoundary/ChunkErrorBoundary';
import { UnsavedChangesPrompt } from './components/unsavedChangesPrompt/UnsavedChangesPrompt';

const SignInPage = lazy(() => import('./pages/auth/SignInPage'));
const HomePage = lazy(() => import('./pages/home/HomePage'));
const UsersPage = lazy(() => import('./pages/users/UsersPage'));
const FormatsPage = lazy(() => import('./pages/formats/FormatsPage'));
const CustomersPage = lazy(() => import('./pages/customers/CustomersPage'));
const SuppliersPage = lazy(() => import('./pages/suppliers/SuppliersPage'));
const ItemsPage = lazy(() => import('./pages/items/ItemsPage'));
const ListsPage = lazy(() => import('./pages/lists/ListsPage'));
const PricingPage = lazy(() => import('./pages/pricing/PricingPage'));
const PricingFormPage = lazy(() => import('./pages/pricing/components/PricingFormPage'));
const WeeklyShipmentsPage = lazy(() => import('./pages/logistics/weeklyShipments/WeeklyShipmentsPage'));
const WeeklyShipmentsIntPage = lazy(() => import('./pages/logistics/weeklyShipmentsInt/WeeklyShipmentsIntPage'));
const SchedulesPage = lazy(() => import('./pages/logistics/schedules/SchedulesPage'));
const ScheduleFormPage = lazy(() => import('./pages/logistics/schedules/components/ScheduleFormPage'));
const TempLoggersPage = lazy(() => import('./pages/logistics/tempLoggers/TempLoggersPage'));
const TempLoggerFormPage = lazy(() => import('./pages/logistics/tempLoggers/components/TempLoggerFormPage'));
const RoutesPage = lazy(() => import('./pages/logistics/routes/RoutesPage'));
const RouteFormPage = lazy(() => import('./pages/logistics/routes/components/RouteFormPage'));

const PageLoader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

const RootLayout = () => (
  <>
    <DeploymentRefresh />
    <UnsavedChangesPrompt />
    <ChunkErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </ChunkErrorBoundary>
  </>
);

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootLayout />}>
      <Route path="/login" element={<SignInPage />} />
      <Route element={<AuthGuard />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />

          <Route element={<AdminGuard />}>
            <Route path="/users" element={<UsersPage />} />
            <Route path="/formats" element={<FormatsPage />} />
          </Route>

          <Route element={<ModuleGuard module="dbm" />}>
            <Route path="/dbm" element={<Navigate to="/customers" replace />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/items" element={<ItemsPage />} />
            <Route path="/incoterms" element={<ListsPage category="incoterms" />} />
            <Route path="/currencies" element={<ListsPage category="currency_pair" />} />
            <Route path="/countries" element={<ListsPage category="country" />} />
            <Route path="/containers" element={<ListsPage category="container" />} />
            <Route path="/shipping-lines" element={<ListsPage category="shipping_line" />} />
            <Route path="/sea-ports" element={<ListsPage category="sea_port" />} />
            <Route path="/payment-terms" element={<ListsPage category="payment_terms" />} />
            <Route path="/brands" element={<ListsPage category="brand" />} />
            <Route path="/hs-codes" element={<ListsPage category="hs_code" />} />
            <Route path="/loading-locations" element={<ListsPage category="loading_location" />} />
            <Route path="/trucking-companies" element={<ListsPage category="trucking_company" />} />
          </Route>

          <Route element={<ModuleGuard module="pricing" />}>
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/pricing/new" element={<PricingFormPage />} />
            <Route path="/pricing/:pricingId" element={<PricingFormPage />} />
          </Route>

          <Route element={<ModuleGuard module="logistics" />}>
            <Route path="/logistics" element={<Navigate to="/logistics/weekly-shipments-il" replace />} />
            <Route path="/logistics/weekly-shipments" element={<Navigate to="/logistics/weekly-shipments-il" replace />} />
            <Route path="/logistics/weekly-shipments-il" element={<WeeklyShipmentsPage />} />
            <Route path="/logistics/weekly-shipments-int" element={<WeeklyShipmentsIntPage />} />
            <Route path="/logistics/schedules" element={<SchedulesPage />} />
            <Route path="/logistics/schedules/new" element={<ScheduleFormPage />} />
            <Route path="/logistics/schedules/:scheduleId" element={<ScheduleFormPage />} />
            <Route path="/logistics/temp-loggers" element={<TempLoggersPage />} />
            <Route path="/logistics/temp-loggers/new" element={<TempLoggerFormPage />} />
            <Route path="/logistics/temp-loggers/:loggerId" element={<TempLoggerFormPage />} />
            <Route path="/logistics/routes" element={<RoutesPage />} />
            <Route path="/logistics/routes/new" element={<RouteFormPage />} />
            <Route path="/logistics/routes/:routeId" element={<RouteFormPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Route>,
  ),
);

export const App = () => (
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  </ThemeProvider>
);

export default App;
