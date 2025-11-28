import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Interface para os dados do perfil do usuário
interface Profile {
  user_id: string;
  full_name?: string;
  registration?: string;
  sector?: string;
  position?: string;
  created_at: string;
}

// Interface para os dados de papel do usuário
interface UserRole {
  user_id: string;
  role: string;
}

// Interface para os dados de participação nos exames
interface ExamParticipation {
  user_id: string;
  passed: boolean;
  completed_at: string;
}

interface IntegrationRecord {
  id: string;
  employee_name: string;
  registration: string;
  sector: string;
  position: string;
  start_date: string; // Data de início da integração
  next_review: string; // Próxima revisão (6 meses após início)
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  completion_date?: string;
}

const IntegrationControl = () => {
  const [records, setRecords] = useState<IntegrationRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<IntegrationRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Summary statistics
  const [stats, setStats] = useState({
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0
  });

  useEffect(() => {
    loadIntegrationRecords();
  }, []);

  useEffect(() => {
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const filtered = records.filter(record =>
        record.employee_name.toLowerCase().includes(term) ||
        record.sector.toLowerCase().includes(term) ||
        record.registration.toLowerCase().includes(term)
      );
      setFilteredRecords(filtered);
    } else {
      setFilteredRecords(records);
    }

    // Calculate statistics
    calculateStats();
  }, [records, searchTerm]);

  const loadIntegrationRecords = async () => {
    try {
      setLoading(true);

      // Load employee profiles with integration information
      const { data: profiles, error: profilesError } = await (supabase
        .from('profiles' as any)
        .select('*') as any);

      if (profilesError) throw profilesError;

      if (profiles) {
        // Process profiles to create integration records
        // First, get user roles to filter out admins
        const { data: userRoles, error: rolesError } = await (supabase
          .from('user_roles' as any)
          .select('user_id, role') as any);

        // Filter out admin users if roles are available
        let filteredProfiles: any[] = profiles;
        if (userRoles) {
          filteredProfiles = profiles.filter((profile: any) => {
            const userRole = userRoles.find((role: any) => role.user_id === profile.user_id);
            return userRole?.role !== 'admin';
          });
        }

        // For each profile, check exam completion status
        const integrationRecords: IntegrationRecord[] = [];
        
        for (const profile of filteredProfiles) {
          // Calculate next review date (6 months after the profile creation date - as integration start date)
          const startDate = new Date(profile.created_at || new Date().toISOString());
          const nextReview = new Date(startDate);
          nextReview.setMonth(startDate.getMonth() + 6);
          
          // Check if the employee has passed all required exams to complete integration
          let status: IntegrationRecord['status'] = 'pending';
          let completionDate: string | undefined = undefined;
          
          // Query exam participation to see if the employee has passed exams
          const { data: examParticipations, error: examError } = await (supabase
            .from('dds_participations' as any)
            .select('passed, completed_at')
            .eq('user_id', (profile as any).user_id)
            .not('passed', 'is', null)
            .order('completed_at', { ascending: false }) as any);
          
          if (examError) {
            console.error('Error fetching exam data for user:', profile.user_id, examError);
          }
          
          // If the employee has passed exams, mark as completed
          if (examParticipations && examParticipations.some(participation => participation.passed)) {
            status = 'completed';
            completionDate = examParticipations[0]?.completed_at;
          } else {
            // If no exams passed, determine status based on time
            const today = new Date();
            const daysSinceStart = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
            
            if (nextReview < today) {
              status = 'overdue';
            } else if (daysSinceStart > 0) {
              status = 'in_progress';
            } else {
              status = 'pending';
            }
          }

          integrationRecords.push({
            id: (profile as any).user_id,
            employee_name: (profile as any).full_name || (profile as any).user_id || 'Funcionário',
            registration: (profile as any).registration || 'N/A',
            sector: (profile as any).sector || 'N/A',
            position: (profile as any).position || 'N/A',
            start_date: (profile as any).created_at || new Date().toISOString(),
            next_review: nextReview.toISOString(),
            status,
            completion_date: completionDate
          });
        }

        setRecords(integrationRecords);
        setFilteredRecords(integrationRecords);
      }
    } catch (error: any) {
      console.error('Error loading integration records:', error);
      toast.error('Erro ao carregar registros de integração');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const pending = filteredRecords.filter(r => r.status === 'pending').length;
    const inProgress = filteredRecords.filter(r => r.status === 'in_progress').length;
    const completed = filteredRecords.filter(r => r.status === 'completed').length;
    const overdue = filteredRecords.filter(r => r.status === 'overdue').length;

    setStats({
      pending,
      inProgress,
      completed,
      overdue
    });
  };

  const getDaysUntilReview = (nextReviewDate: string) => {
    const today = new Date();
    const reviewDate = new Date(nextReviewDate);
    const diffTime = reviewDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusText = (record: IntegrationRecord) => {
    const daysUntilReview = getDaysUntilReview(record.next_review);

    switch (record.status) {
      case 'completed':
        return `Concluído, revisão em ${daysUntilReview} dias`;
      case 'in_progress':
        return `Em andamento, revisão em ${daysUntilReview} dias`;
      case 'overdue':
        return `Bloqueado, atrasado em ${Math.abs(daysUntilReview)} dias`;
      case 'pending':
        return `Pendente, revisão em ${daysUntilReview} dias`;
      default:
        return 'Status desconhecido';
    }
  };

  const getStatusVariant = (status: IntegrationRecord['status']) => {
    switch (status) {
      case 'completed': return 'default';
      case 'in_progress': return 'secondary';
      case 'overdue': return 'destructive';
      case 'pending': return 'outline';
      default: return 'outline';
    }
  };

  const getStatusColor = (status: IntegrationRecord['status']) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-green-50 border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl text-green-800">{stats.completed}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-green-600 font-medium">Concluídos</p>
          </CardContent>
        </Card>

        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl text-blue-800">{stats.inProgress}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-blue-600 font-medium">Andamento</p>
          </CardContent>
        </Card>

        <Card className="bg-yellow-50 border-yellow-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl text-yellow-800">{stats.pending}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-yellow-600 font-medium">Pendentes</p>
          </CardContent>
        </Card>

        <Card className="bg-red-50 border-red-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl text-red-800">{stats.overdue}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-red-600 font-medium">Bloqueados</p>
          </CardContent>
        </Card>
      </div>

      {/* Search Section */}
      <Card>
        <CardHeader>
          <CardTitle>🔍 Consulta de Integração</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Buscar por nome, setor ou matrícula..."
              value={searchTerm}
              onChange={handleSearch}
              className="max-w-md"
            />
            <Button
              onClick={() => setSearchTerm('')}
              variant="outline"
            >
              Limpar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Records Table */}
      <Card>
        <CardHeader>
          <CardTitle>📋 Registros de Integração</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              <p className="mt-2 text-muted-foreground">Carregando registros de integração...</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum registro de integração encontrado
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Funcionário
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Setor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Data de Início
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Próxima Revisão
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{record.employee_name}</div>
                        <div className="text-sm text-gray-500">{record.registration}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{record.sector}</div>
                        <div className="text-sm text-gray-500">{record.position}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(record.start_date).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(record.next_review).toLocaleDateString('pt-BR')}
                        <div className="text-xs text-gray-400">
                          {getDaysUntilReview(record.next_review) > 0
                            ? `${getDaysUntilReview(record.next_review)} dias restantes`
                            : `${Math.abs(getDaysUntilReview(record.next_review))} dias atrasado`}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getStatusVariant(record.status)} className={getStatusColor(record.status)}>
                          {getStatusText(record)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default IntegrationControl;