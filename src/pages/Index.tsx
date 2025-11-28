import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Users } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-6xl bg-gray-200 border border-gray-600 shadow-2xl">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="mx-auto w-[16.5rem] h-[16.5rem] bg-primary rounded-full flex items-center justify-center overflow-hidden">
            <img
              src="src/assets/training.png"
              alt="Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div>
            <CardTitle className="text-4xl font-bold mb-3">Sistema de Integração</CardTitle>
            <CardTitle className="text-2xl text-primary mb-4">SetorSeguro Operações Integradas</CardTitle>
            <CardDescription className="text-lg text-primary">
              Bem-vindo ao ambiente de integração operacional.<br />
              Escolha seu tipo de acesso para continuar.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pb-8">
          <div className="grid md:grid-cols-2 gap-6">
            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105 border-2 hover:border-primary"
              onClick={() => navigate('/admin/login')}
            >
              <CardHeader className="text-center">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <CardTitle className="text-xl">Sou Administrador</CardTitle>
                <CardDescription>
                  Acesso completo ao sistema de gerenciamento
                </CardDescription>
              </CardHeader>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105 border-2 hover:border-accent"
              onClick={() => navigate('/funcionario/login')}
            >
              <CardHeader className="text-center">
                <div className="mx-auto w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mb-4">
                  <Users className="w-8 h-8 text-accent" />
                </div>
                <CardTitle className="text-xl">Sou Funcionário</CardTitle>
                <CardDescription>
                  Acesso aos módulos de integração e treinamento
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Index;
