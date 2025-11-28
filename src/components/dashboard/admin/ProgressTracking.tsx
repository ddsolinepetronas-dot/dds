import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface UserWithProfile {
  id: string;
  email: string;
  full_name: string;
  registration: string;
  sector: string;
  position: string;
  role: string;
  videos_watched: number;
  total_videos: number;
  exam_score: number | null;
  exam_status: 'pending' | 'approved' | 'failed';
}

const ProgressTracking = () => {
  const [employeesProgress, setEmployeesProgress] = useState<UserWithProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState('all');

  // Remover a função antiga e o useEffect que a chama

  // Mais uma tentativa para obter os dados de forma correta
  const loadProgressDataCorrect = async () => {
    try {
      setIsLoading(true);

      // Obter todos os perfis com os dados de usuário
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          full_name,
          registration,
          sector,
          position
        `);

      if (profilesError) throw profilesError;

      const progressData = [];

      // Para cada perfil, obter informações de progresso
      for (const profile of profiles) {
        // Obter email do usuário
        const { data: userData, error: userEmailError } = await supabase
          .from('auth.users')
          .select('email')
          .eq('id', profile.user_id)
          .single();

        // Separadamente, obter o papel do usuário
        const { data: userRole, error: userRoleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', profile.user_id)
          .single();

        // Obter o total de DDS sessions ativas para o setor do usuário
        const { count: totalSessions, error: totalSessionsError } = await supabase
          .from('dds_sessions')
          .select('*', { count: 'exact', head: true })
          .eq('sector', profile.sector)
          .eq('is_active', true);

        if (totalSessionsError) {
          console.warn('Error getting total sessions:', totalSessionsError);
        }

        // Obter o número de participações (exames realizados) para o setor
        const { count: examCount, error: examCountError } = await supabase
          .from('dds_participations')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', profile.user_id)
          .eq('sector', profile.sector);

        if (examCountError) {
          console.warn('Error getting exam count:', examCountError);
        }

        // Obter o último exame realizado pelo usuário no setor
        const { data: latestExam, error: latestExamError } = await supabase
          .from('dds_participations')
          .select('score, passed, completed_at')
          .eq('user_id', profile.user_id)
          .eq('sector', profile.sector)
          .order('completed_at', { ascending: false })
          .limit(1)
          .single();

        let examScore: number | null = null;
        let examStatus: 'pending' | 'approved' | 'failed' = 'pending';

        if (latestExam) {
          examScore = latestExam.score;
          examStatus = latestExam.passed ? 'approved' : 'failed';
        }

        // Para o número de vídeos assistidos, vamos considerar o número de participações
        // como proxy para vídeos assistidos
        const videosWatched = examCount || 0;

        progressData.push({
          id: profile.user_id,
          email: userData?.email || 'N/A',
          full_name: profile.full_name,
          registration: profile.registration,
          sector: profile.sector,
          position: profile.position,
          role: userRole?.role || 'employee', // Default role
          videos_watched: videosWatched,
          total_videos: totalSessions || 0,
          exam_score: examScore,
          exam_status: examStatus,
        });
      }

      setEmployeesProgress(progressData);
    } catch (error: any) {
      console.error('Error loading progress data:', error);
      toast.error('Erro ao carregar dados de progresso: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Carregar dados corretamente
  useEffect(() => {
    loadProgressDataCorrect();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4 text-warning" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-success/10 text-success hover:bg-success/20">Aprovado</Badge>;
      case 'failed':
        return <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/20">Reprovado</Badge>;
      default:
        return <Badge className="bg-warning/10 text-warning hover:bg-warning/20">Pendente</Badge>;
    }
  };

  const filteredEmployees = selectedSector === 'all' 
    ? employeesProgress 
    : employeesProgress.filter(emp => emp.sector === selectedSector);

  // Obter setores únicos para o filtro
  const uniqueSectors = [...new Set(employeesProgress.map(emp => emp.sector))];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Acompanhamento de Progresso</CardTitle>
          <CardDescription>Monitore o progresso dos funcionários nos treinamentos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex justify-end">
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">Todos os Setores</option>
              {uniqueSectors.map(sector => (
                <option key={sector} value={sector}>{sector}</option>
              ))}
            </select>
          </div>
          
          {isLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              <p className="mt-2 text-muted-foreground">Carregando dados de progresso...</p>
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Setor</TableHead>
                    <TableHead>Matrícula</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Vídeos</TableHead>
                    <TableHead>Progresso</TableHead>
                    <TableHead>Nota</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map((employee) => {
                    const progress = employee.total_videos > 0 
                      ? (employee.videos_watched / employee.total_videos) * 100 
                      : 0;
                    return (
                      <TableRow key={employee.id}>
                        <TableCell className="font-medium">{employee.full_name}</TableCell>
                        <TableCell>{employee.sector}</TableCell>
                        <TableCell>{employee.registration}</TableCell>
                        <TableCell>{employee.position}</TableCell>
                        <TableCell>
                          {employee.videos_watched}/{employee.total_videos}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={progress} className="w-24" />
                            <span className="text-sm text-muted-foreground">{Math.round(progress)}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {employee.exam_score !== null ? (
                            <span className={`font-medium ${employee.exam_score >= 80 ? 'text-success' : 'text-destructive'}`}>
                              {employee.exam_score}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(employee.exam_status)}
                            {getStatusBadge(employee.exam_status)}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProgressTracking;
