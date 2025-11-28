import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, BookOpen, FileQuestion, BarChart3, MessageSquare, LogOut, CalendarCheck, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EmployeeManagement from './admin/EmployeeManagement';
import ContentManagement from './admin/ContentManagement';
import QuestionBank from './admin/QuestionBank';
import ProgressTracking from './admin/ProgressTracking';
import Reports from './admin/Reports';
import IntegrationControl from './admin/IntegrationControl';
import DDSManagement from './admin/DDSManagement';

type AdminSection = 'overview' | 'users' | 'content' | 'questions' | 'tracking' | 'reports' | 'integration' | 'dds';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const menuItems = [
    { id: 'users' as AdminSection, label: 'Gerenciar Usuários', icon: Users, description: 'Cadastre e gerencie funcionários' },
    { id: 'content' as AdminSection, label: 'Gerenciar Conteúdo', icon: BookOpen, description: 'Adicione vídeos e textos de treinamento' },
    { id: 'questions' as AdminSection, label: 'Banco de Questões', icon: FileQuestion, description: 'Crie e edite perguntas das provas' },
    { id: 'tracking' as AdminSection, label: 'Acompanhamento', icon: BarChart3, description: 'Monitore o progresso dos funcionários' },
    { id: 'reports' as AdminSection, label: 'Relatórios', icon: MessageSquare, description: 'Visualize feedbacks e presenças' },
    { id: 'integration' as AdminSection, label: 'Controle de Integração', icon: CalendarCheck, description: 'Acompanhe integrações a cada 6 meses' },
    { id: 'dds' as AdminSection, label: 'Gestão de DDS', icon: ShieldCheck, description: 'Gerencie DDSs com provas dinâmicas' },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'users':
        return <EmployeeManagement />;
      case 'content':
        return <ContentManagement />;
      case 'questions':
        return <QuestionBank />;
      case 'tracking':
        return <ProgressTracking />;
      case 'reports':
        return <Reports />;
      case 'integration':
        return <IntegrationControl />;
      case 'dds':
        return <DDSManagement />;
      default:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Card 
                  key={item.id} 
                  className="cursor-pointer hover-lift border-none shadow-md hover:shadow-xl bg-white/80 backdrop-blur-sm transition-all duration-300 group overflow-hidden relative"
                  onClick={() => setActiveSection(item.id)}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-primary/10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
                  <CardHeader className="relative z-10">
                    <div className="w-14 h-14 bg-gradient-primary rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform duration-300">
                      <Icon className="w-7 h-7 text-primary-foreground" />
                    </div>
                    <CardTitle className="text-xl font-bold text-gray-800 group-hover:text-primary transition-colors">
                      {item.label}
                    </CardTitle>
                    <CardDescription className="text-base text-gray-500">
                      {item.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-secondary/30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50 to-secondary/30">
      <header className="sticky top-0 z-50 glass border-b border-white/20">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-6">
            {activeSection !== 'overview' && (
              <Button 
                variant="ghost" 
                onClick={() => setActiveSection('overview')}
                className="group flex items-center gap-2 hover:bg-primary/10 hover:text-primary transition-colors"
              >
                <span className="group-hover:-translate-x-1 transition-transform">←</span>
                Voltar ao Menu
              </Button>
            )}
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600">
                Painel Administrativo
              </h1>
              <p className="text-sm text-muted-foreground font-medium">
                Bem-vindo, <span className="text-primary">{user?.name}</span>
              </p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={handleLogout}
            className="border-destructive/20 text-destructive hover:bg-destructive hover:text-white transition-colors shadow-sm"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {renderContent()}
      </main>
    </div>
  );
};

export default AdminDashboard;
