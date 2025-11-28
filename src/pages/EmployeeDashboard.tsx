import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import EmployeeDashboardComponent from '@/components/dashboard/EmployeeDashboard';

const EmployeeDashboard = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/funcionario/login');
    } else if (!loading && user?.role !== 'employee') {
      // If user is not employee, redirect to appropriate dashboard
      if (user?.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/login');
      }
    }
  }, [isAuthenticated, user, navigate, loading]);

  if (loading) {
    // Show a loading state while checking authentication
    return (
      <div className="min-h-screen flex items-center justify-center bg-secondary/30">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          <p className="mt-4 text-lg text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'employee') {
    return null;
  }

  return <EmployeeDashboardComponent />;
};

export default EmployeeDashboard;