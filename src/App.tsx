import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import Index from "./pages/Index";
import AdminLogin from "./pages/AdminLogin";
import FuncionarioLogin from "./pages/FuncionarioLogin";
import AdminDashboard from "./pages/AdminDashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import Dashboard from "./pages/Dashboard";
import Training from "./pages/Training";
import TrainingContent from "./pages/TrainingContent";
import Exam from "./pages/Exam";
import ExamInProgress from "./pages/ExamInProgress";
import ExamResults from "./pages/ExamResults";
import Attendance from "./pages/Attendance";
import DDSDay from "./pages/DDSDay";
import Feedback from "./pages/Feedback";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/funcionario/login" element={<FuncionarioLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/training" element={<Training />} />
            <Route path="/training/:sectorId" element={<TrainingContent />} />
            <Route path="/exam" element={<Exam />} />
            <Route path="/exam/:examId" element={<ExamInProgress />} />
            <Route path="/exam-results" element={<ExamResults />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/dds-day" element={<DDSDay />} />
            <Route path="/feedback" element={<Feedback />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
