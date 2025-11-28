import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, ClipboardCheck, Users as UsersIcon, MessageSquare, LogOut, GraduationCap, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const EmployeeDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const menuItems = [
    {
      title: 'DDS do Dia',
      description: 'Participe do Diálogo Diário de Segurança',
      icon: ShieldCheck,
      color: 'bg-success',
      path: '/dds-day',
    },
    {
      title: 'Iniciar Treinamento',
      description: 'Acesse os conteúdos de treinamento por setor',
      icon: BookOpen,
      color: 'bg-primary',
      path: '/training',
    },
    {
      title: 'Realizar Prova',
      description: 'Faça as avaliações de conhecimento',
      icon: ClipboardCheck,
      color: 'bg-accent',
      path: '/exam',
    },
    {
      title: 'Lista de Presença',
      description: 'Confirme sua presença nos treinamentos',
      icon: UsersIcon,
      color: 'bg-warning',
      path: '/attendance',
    },
    {
      title: 'Fale Conosco',
      description: 'Envie sugestões, reclamações ou denúncias',
      icon: MessageSquare,
      color: 'bg-destructive',
      path: '/feedback',
    },
  ];

  return (
    <div className="min-h-screen bg-secondary/30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50 to-secondary/30">
      <header className="sticky top-0 z-50 glass border-b border-white/20">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600">
                Integration Training
              </h1>
              <p className="text-sm text-muted-foreground font-medium">
                Olá, <span className="text-primary">{user?.name}</span>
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

      <main className="container mx-auto px-6 py-12">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center space-y-4 animate-fade-in">
            <h2 className="text-4xl font-bold text-gray-900 tracking-tight">
              Bem-vindo ao seu Portal
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Acesse seus treinamentos, realize provas e acompanhe seu progresso de forma simples e rápida.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-in-up">
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  className={`cursor-pointer hover-lift border-none shadow-md hover:shadow-xl bg-white/80 backdrop-blur-sm transition-all duration-300 group overflow-hidden relative ${index === 0 ? 'md:col-span-2 lg:col-span-1' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <div className={`absolute top-0 right-0 w-32 h-32 opacity-10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 ${item.color.replace('bg-', 'bg-')}`} />
                  <CardHeader className="relative z-10">
                    <div className={`w-16 h-16 ${item.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-gray-800 group-hover:text-primary transition-colors">
                      {item.title}
                    </CardTitle>
                    <CardDescription className="text-base text-gray-500 mt-2">
                      {item.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default EmployeeDashboard;
