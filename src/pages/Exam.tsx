import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface DDSSession {
  id: string;
  title: string;
  description: string;
  sector: string;
  is_active: boolean;
  questions_to_draw: number;
  passing_score: number;
}

const Exam = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState<DDSSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      setIsLoading(true);
      
      // Get active training sessions that can be used as exams
      const { data: sessions, error } = await supabase
        .from('dds_sessions')
        .select('id, title, description, sector, is_active, questions_to_draw, passing_score')
        .eq('is_active', true)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setExams(sessions || []);
    } catch (error: any) {
      console.error('Error loading exams:', error);
      toast.error('Erro ao carregar provas: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const sectorNames: Record<string, string> = {
    portaria1: 'Portaria 1',
    portaria2: 'Portaria 2',
    balanca: 'Balança 1 e 2',
    cftv: 'Central de CFTV',
    vigilancia: 'Vigilância',
    ssma: 'SSMA (Saúde, Segurança e Meio Ambiente)',
  };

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
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Selecione a Prova</h1>
            <p className="text-lg text-muted-foreground">
              Escolha qual avaliação você deseja realizar
            </p>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {exams.length > 0 ? (
                exams.map((exam) => (
                  <Card key={exam.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                            <ClipboardCheck className="w-6 h-6 text-primary-foreground" />
                          </div>
                          <div>
                            <CardTitle>{exam.title}</CardTitle>
                            <CardDescription>
                              {exam.description} • {sectorNames[exam.sector] || exam.sector}
                            </CardDescription>
                          </div>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button>Iniciar Prova</Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Instruções da Prova</AlertDialogTitle>
                              <AlertDialogDescription className="space-y-2">
                                <p>Você terá <strong>20 minutos</strong> para completar a prova.</p>
                                <p>É necessário <strong>{exam.passing_score}% de acertos</strong> para aprovação.</p>
                                <p>Serão sorteadas <strong>{exam.questions_to_draw} questões</strong> aleatoriamente.</p>
                                <p className="text-destructive font-semibold">
                                  Após iniciar, o cronômetro começará imediatamente!
                                </p>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => navigate(`/exam/${exam.id}`)}>
                                Iniciar Prova
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardHeader>
                  </Card>
                ))
              ) : (
                <div className="text-center py-12">
                  <ClipboardCheck className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Nenhuma prova disponível</h3>
                  <p className="text-muted-foreground">
                    Não há provas ativas no momento. Entre em contato com o administrador.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Exam;