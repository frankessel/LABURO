import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/store/AppContext";
import Home from "./pages/Home";
import Batteries from "./pages/Batteries";
import Autonomy from "./pages/Autonomy";
import Motors from "./pages/Motors";
import Admin from "./pages/Admin";
import PreventiveBuilder from "./pages/PreventiveBuilder";
import PreventiveForm from "./pages/PreventiveForm";
import PreventiveTemplates from "./pages/PreventiveTemplates";
import Login from "./pages/Login";
import Welcome from "./pages/Welcome";
import CreateOrganization from "./pages/CreateOrganization";
import JoinOrganization from "./pages/JoinOrganization";
import MyOrganizations from "./pages/MyOrganizations";
import OrganizationAdmin from "./pages/OrganizationAdmin";
import NotFound from "./pages/NotFound";
import { RequireAuth } from "./components/RequireAuth";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/login" element={<Login />} />
              <Route path="/welcome" element={<RequireAuth><Welcome /></RequireAuth>} />
              <Route path="/organizations/create" element={<RequireAuth><CreateOrganization /></RequireAuth>} />
              <Route path="/organizations/join" element={<RequireAuth><JoinOrganization /></RequireAuth>} />
              <Route path="/organizations/list" element={<RequireAuth><MyOrganizations /></RequireAuth>} />
              <Route path="/organizations/:orgId/admin" element={<RequireAuth><OrganizationAdmin /></RequireAuth>} />
              <Route path="/dashboard" element={<RequireAuth><Home /></RequireAuth>} />
              <Route path="/batteries" element={<RequireAuth><Batteries /></RequireAuth>} />
              <Route path="/autonomy" element={<RequireAuth><Autonomy /></RequireAuth>} />
              <Route path="/motors" element={<RequireAuth><Motors /></RequireAuth>} />
              <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
              <Route path="/admin/new-preventive" element={<RequireAuth><PreventiveBuilder /></RequireAuth>} />
              <Route path="/admin/edit-preventive/:id" element={<RequireAuth><PreventiveBuilder /></RequireAuth>} />
              <Route path="/preventives" element={<RequireAuth><PreventiveTemplates /></RequireAuth>} />
              <Route path="/preventive/:id" element={<RequireAuth><PreventiveForm /></RequireAuth>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AppProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
