import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ExamResult {
  id: string;
  dds_session_id: string;
  user_id: string;
  score: number;
  passing_score: number;
  passed: boolean;
  completed_at: string;
  dds_session: {
    title: string;
  };
}

const ExamResults = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { score, passed, examInfo } = location.state || { score: 0, passed: false, examInfo: null };
  const { user } = useAuth();
  const [historicalResults, setHistoricalResults] = useState<ExamResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load historical results
  useEffect(() => {
    loadHistoricalResults();
  }, [user]);

  const loadHistoricalResults = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('dds_participations')
        .select(`
          id,
          dds_session_id,
          user_id,
          score,
          passing_score,
          passed,
          completed_at,
          dds_sessions (title)
        `)
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false })
        .limit(5); // Get last 5 exams

      if (error) throw error;

      setHistoricalResults(data as ExamResult[] || []);
    } catch (error: any) {
      console.error('Error loading historical results:', error);
      toast.error('Erro ao carregar histórico de provas');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary/30 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Current Exam Results */}
        <Card className="max-w-lg mx-auto mb-8">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              {passed ? (
                <CheckCircle className="w-20 h-20 text-green-500" />
              ) : (
                <XCircle className="w-20 h-20 text-destructive" />
              )}
            </div>
            <CardTitle className="text-3xl">
              {passed ? 'APROVADO!' : 'REPROVADO'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-2">Sua pontuação:</p>
              <p className="text-5xl font-bold text-foreground">{score?.toFixed(1) || '0'}%</p>
            </div>

            <div className="text-center text-sm text-muted-foreground">
              {passed ? (
                <p>
                  Parabéns! Você atingiu a pontuação mínima de {examInfo?.passing_score || 80}% para aprovação.
                </p>
              ) : (
                <p>
                  Você precisa de pelo menos {examInfo?.passing_score || 80}% para aprovação. 
                  Continue estudando e tente novamente!
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Button onClick={() => navigate('/dashboard')} className="w-full">
                Voltar ao Dashboard
              </Button>
              {!passed && (
                <Button variant="outline" onClick={() => navigate('/exam')} className="w-full">
                  Tentar Novamente
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Historical Results */}
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Provas</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : historicalResults.length > 0 ? (
              <div className="space-y-4">
                {historicalResults.map((result) => (
                  <div key={result.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">{result.dds_session?.title || 'Prova'}</h4>
                      <p className="text-sm text-muted-foreground">
                        {new Date(result.completed_at).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className={`text-lg font-semibold ${result.passed ? 'text-green-500' : 'text-destructive'}`}>
                        {result.score.toFixed(1)}%
                      </div>
                      <div className={`w-3 h-3 rounded-full ${result.passed ? 'bg-green-500' : 'bg-destructive'}`}></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma prova realizada até o momento.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ExamResults;