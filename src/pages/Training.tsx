import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ShieldCheck, Scale, Camera, UserCheck, DoorOpen } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const Training = () => {
  const navigate = useNavigate();
  const [availableSectors, setAvailableSectors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAvailableSectors();
  }, []);

  const loadAvailableSectors = async () => {
    try {
      setIsLoading(true);
      
      // Get all unique sectors that have at least one active training session
      const { data: sessions, error, count } = await supabase
        .from('dds_sessions')
        .select('sector', { count: 'exact' })
        .eq('is_active', true)
        .not('sector', 'is', null) // Ensure sector is not null
        .order('sector', { ascending: true });

      console.log('DDS Sessions query result:', { data: sessions, error, count });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Get unique sectors that have active training
      const uniqueSectors = [...new Set(sessions?.map(session => session.sector) || [])];
      console.log('Unique sectors with active content:', uniqueSectors);

      // Define all possible sectors with their details
      const allSectors = [
        {
          id: 'portaria1',
          title: 'PORTARIA 1',
          description: 'Treinamento para Portaria 1',
          icon: DoorOpen,
          color: 'bg-primary',
        },
        {
          id: 'portaria2',
          title: 'PORTARIA 2',
          description: 'Treinamento para Portaria 2',
          icon: DoorOpen,
          color: 'bg-accent',
        },
        {
          id: 'balanca',
          title: 'BALANÇA 1 E 2',
          description: 'Treinamento para Balanças',
          icon: Scale,
          color: 'bg-warning',
        },
        {
          id: 'cftv',
          title: 'CENTRAL DE CFTV',
          description: 'Treinamento para CFTV',
          icon: Camera,
          color: 'bg-destructive',
        },
        {
          id: 'vigilancia',
          title: 'VIGILÂNCIA',
          description: 'Treinamento de Vigilância',
          icon: ShieldCheck,
          color: 'bg-primary',
        },
        {
          id: 'ssma',
          title: 'SSMA',
          description: 'Saúde, Segurança e Meio Ambiente',
          icon: UserCheck,
          color: 'bg-accent',
        },
      ];

      // Filter sectors that have active training content
      const sectorsWithContent = allSectors.filter(sector => 
        uniqueSectors.includes(sector.id)
      );
      console.log('Filtered sectors with content:', sectorsWithContent);

      setAvailableSectors(sectorsWithContent);
    } catch (error: any) {
      console.error('Error loading available sectors:', error);
      toast.error('Erro ao carregar setores disponíveis: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const sectorIcons: Record<string, any> = {
    portaria1: DoorOpen,
    portaria2: DoorOpen,
    balanca: Scale,
    cftv: Camera,
    vigilancia: ShieldCheck,
    ssma: UserCheck,
  };

  const sectorColors: Record<string, string> = {
    portaria1: 'bg-primary',
    portaria2: 'bg-accent',
    balanca: 'bg-warning',
    cftv: 'bg-destructive',
    vigilancia: 'bg-primary',
    ssma: 'bg-accent',
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary/30">
        <header className="bg-card border-b border-border shadow-sm">
          <div className="container mx-auto px-4 py-4">
            <Button variant="ghost" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao Dashboard
            </Button>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold text-foreground">Escolha o Setor de Treinamento</h1>
              <p className="text-lg text-muted-foreground">
                Selecione o setor que você deseja treinar
              </p>
            </div>

            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar ao Dashboard
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Escolha o Setor de Treinamento</h1>
            <p className="text-lg text-muted-foreground">
              Selecione o setor que você deseja treinar
            </p>
          </div>

          {availableSectors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableSectors.map((sector) => {
                const Icon = sectorIcons[sector.id] || DoorOpen;
                const color = sectorColors[sector.id] || 'bg-primary';
                
                return (
                  <Card
                    key={sector.id}
                    className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105"
                    onClick={() => navigate(`/training/${sector.id}`)}
                  >
                    <CardHeader>
                      <div className={`w-14 h-14 ${color} rounded-xl flex items-center justify-center mb-4`}>
                        <Icon className="w-7 h-7 text-white" />
                      </div>
                      <CardTitle className="text-xl">{sector.title}</CardTitle>
                      <CardDescription>{sector.description}</CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
                <UserCheck className="w-12 h-12 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Nenhum treinamento disponível</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Não há treinamentos ativos disponíveis no momento. Entre em contato com o administrador.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Training;