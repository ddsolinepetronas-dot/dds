import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Users as UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Feedback {
  id: string;
  type: string; // 'sugestao' | 'reclamacao' | 'denuncia'
  author: string;
  message: string;
  date: string;
  isAnonymous: boolean;
  employee_name: string;
  created_at: string;
}

interface Attendance {
  id: string;
  employee_name: string;
  employee_registration: string;
  document?: string;
  company?: string;
  sector: string;
  training_date: string;
  status: 'present' | 'absent';
  created_at: string;
  signature_data?: string;
}

const Reports = () => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAttendance, setSelectedAttendance] = useState<Attendance | null>(null);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isClearConfirmationOpen, setIsClearConfirmationOpen] = useState(false);

  useEffect(() => {
    loadReportsData();
  }, []);

  const loadReportsData = async () => {
    try {
      setIsLoading(true);

      // Carregar apenas feedbacks da tabela "feedbacks" no Supabase
      const { data: feedbackData, error: feedbackError } = await supabase
        .from('feedbacks')
        .select('*')
        .order('created_at', { ascending: false }) as any;

      if (feedbackError) {
        console.error('Feedback table error:', feedbackError);
        if (feedbackError.code !== '42P01') {
          toast.error('Erro ao carregar feedbacks: ' + feedbackError.message);
        }
        setFeedbacks([]);
      } else if (feedbackData) {
        // Mapear feedbacks do banco de dados
        const mappedFeedbacks = feedbackData.map((fb: any) => ({
          id: fb.id,
          type: fb.type || 'suggestion',
          author: fb.author || 'Anônimo',
          message: fb.comment || fb.message || fb.feedback || fb.description || 'Sem mensagem',
          date: fb.created_at || fb.updated_at,
          isAnonymous: fb.is_anonymous || fb.anonymous || false,
          employee_name: fb.employee_name || fb.author || 'Anônimo',
          created_at: fb.created_at || fb.updated_at
        }));

        // Converter os tipos de inglês para português para exibição
        const adjustedFeedbacks = mappedFeedbacks.map(fb => ({
          ...fb,
          type: fb.type === 'report' ? 'denuncia' :
            fb.type === 'complaint' ? 'reclamacao' :
              fb.type === 'suggestion' ? 'sugestao' : fb.type
        }));

        setFeedbacks(adjustedFeedbacks);
      } else {
        setFeedbacks([]);
      }

      // Carregar dados de presença apenas da tabela dds_participations
      // filtrando apenas registros de presença manual (não DDS diário)
      let manualAttendanceFromParticipations: any[] = [];

      try {
        const { data: manualAttendanceData, error: manualAttendanceError } = await supabase
          .from('dds_participations')
          .select(`
            id,
            employee_name,
            employee_registration,
            sector,
            score,
            passing_score,
            passed,
            signature_data,
            completed_at,
            dds_session_id
          `)
          .order('completed_at', { ascending: false }) as any;

        if (manualAttendanceError) {
          console.error('Error loading manual attendance from dds_participations:', manualAttendanceError);
        } else if (manualAttendanceData) {
          // Filtrar apenas registros de presença manual (do painel funcionário)
          // Excluir registros de DDS diário que têm scores reais e session IDs normais
          manualAttendanceFromParticipations = manualAttendanceData.filter((att: any) => {
            // Presenças manuais do painel funcionário têm:
            // - session ID especial ('00000000-0000-0000-0000-000000000001') ou
            // - características de presença (score=0, passing_score=0, passed=true)
            return att.dds_session_id === '00000000-0000-0000-0000-000000000001'  // Presença manual
              || (att.score === 0 && att.passing_score === 0 && att.passed === true);  // Presença manual com 0 pontos
          });
        }
      } catch (error: any) {
        console.error('Error loading attendance from dds_participations:', error);
      }

      // Mapear dados de dds_participations filtrados
      const combinedAttendances = manualAttendanceFromParticipations.map((att: any) => ({
        id: att.id,
        employee_name: att.employee_name,
        employee_registration: att.employee_registration || 'N/A',
        document: 'N/A', // Não armazenado em dds_participations
        company: 'N/A', // Não armazenado em dds_participations
        sector: att.sector,
        training_date: att.completed_at,
        status: 'present' as const,
        created_at: att.completed_at,
        signature_data: att.signature_data || ''
      }));

      // Ordenar combinados por data (mais recente primeiro)
      combinedAttendances.sort((a, b) => new Date(b.training_date).getTime() - new Date(a.training_date).getTime());

      setAttendances(combinedAttendances as Attendance[]);
    } catch (error: any) {
      console.error('Error loading reports data:', error);
      toast.error('Erro ao carregar dados de relatórios: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getFeedbackBadge = (type: string) => {
    switch (type) {
      case 'sugestao': // Handle the Portuguese version from the form
      case 'suggestion':
        return <Badge className="bg-primary/10 text-primary hover:bg-primary/20">Sugestão</Badge>;
      case 'reclamacao': // Handle the Portuguese version from the form
      case 'complaint':
        return <Badge className="bg-warning/10 text-warning hover:bg-warning/20">Reclamação</Badge>;
      case 'denuncia': // Handle the Portuguese version from the form
      case 'report':
        return <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/20">Denúncia</Badge>;
      default:
        return <Badge className="bg-muted/10 text-muted-foreground hover:bg-muted/20">Outro</Badge>;
    }
  };

  const exportarPDF = () => {
    if (attendances.length === 0) {
      toast.error('Não há registros para exportar.');
      return;
    }

    // Create a new window with the table
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const tableContent = attendances.map(attendance =>
        `<tr>
          <td>${attendance.employee_name}</td>
          <td>${attendance.employee_registration}</td>
          <td>${attendance.document || 'N/A'}</td>
          <td>${attendance.company || 'N/A'}</td>
          <td>${attendance.sector}</td>
          <td>${new Date(attendance.training_date).toLocaleDateString('pt-BR')} ${new Date(attendance.training_date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</td>
          <td>${attendance.status}</td>
        </tr>`
      ).join('');

      printWindow.document.write(`
        <html>
          <head>
            <title>Lista de Presença - Exportação</title>
            <style>
              body { font-family: Arial, sans-serif; }
              table { border-collapse: collapse; width: 100%; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
              h1 { text-align: center; }
            </style>
          </head>
          <body>
            <h1>Lista de Presença - Registro de Participantes</h1>
            <table>
              <thead>
                <tr>
                  <th>Nome Completo</th>
                  <th>Matrícula/RE</th>
                  <th>Documento</th>
                  <th>Empresa</th>
                  <th>Setor</th>
                  <th>Data/Hora</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${tableContent}
              </tbody>
            </table>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const enviarPorEmail = () => {
    if (attendances.length === 0) {
      toast.error('Não há registros para enviar.');
      return;
    }

    const subject = encodeURIComponent('Lista de Presença - Registro de Participantes');
    const participantList = attendances.map(attendance =>
      `Nome: ${attendance.employee_name}\nMatrícula: ${attendance.employee_registration}\nDocumento: ${attendance.document || 'N/A'}\nEmpresa: ${attendance.company || 'N/A'}\nSetor: ${attendance.sector}\nData/Hora: ${new Date(attendance.training_date).toLocaleDateString('pt-BR')} ${new Date(attendance.training_date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n\n`
    ).join('');
    const body = encodeURIComponent(
      'Lista de Participantes:\n\n' + participantList
    );

    window.location.href = 'mailto:?subject=' + subject + '&body=' + body;
  };

  const confirmarLimparLista = () => {
    setIsClearConfirmationOpen(true);
  };

  const limparLista = async () => {
    try {
      setIsLoading(true);
      console.log('Iniciando limpeza da lista de presença...');

      let totalDeleted = 0;
      let hasRealErrors = false; // Only consider real errors

      // Clear manual attendance records from dds_participations table only
      try {
        // First, get records that match the criteria (for verification)
        // We'll use multiple queries since the or() syntax can sometimes be problematic
        let allRecordsToBeDeleted: any[] = [];

        // Get records with special session ID
        const { data: sessionIdRecords, error: sessionIdError } = await supabase
          .from('dds_participations')
          .select('id')
          .eq('dds_session_id', '00000000-0000-0000-0000-000000000001');

        if (sessionIdError) {
          console.error('Error selecting records by session ID:', sessionIdError);
          hasRealErrors = true;
        } else if (sessionIdRecords) {
          allRecordsToBeDeleted = [...allRecordsToBeDeleted, ...sessionIdRecords];
        }

        // Get records with manual attendance characteristics (score=0, passing_score=0, passed=true)
        const { data: characteristicsRecords, error: characteristicsError } = await supabase
          .from('dds_participations')
          .select('id')
          .eq('score', 0)
          .eq('passing_score', 0)
          .eq('passed', true);

        if (characteristicsError) {
          console.error('Error selecting records by characteristics:', characteristicsError);
          hasRealErrors = true;
        } else if (characteristicsRecords) {
          // Combine but avoid duplicates
          const characteristicIds = characteristicsRecords.map((r: any) => r.id);
          const sessionIdIds = sessionIdRecords?.map((r: any) => r.id) || [];

          // Add records that aren't already included
          const uniqueRecords = [...sessionIdRecords || [], ...characteristicsRecords.filter(
            (r: any) => !sessionIdIds.includes(r.id)
          )];

          allRecordsToBeDeleted = uniqueRecords;
        }

        console.log('Registros que serão deletados:', allRecordsToBeDeleted.length);

        // Now delete those records
        if (allRecordsToBeDeleted && allRecordsToBeDeleted.length > 0) {
          const idsToDelete = allRecordsToBeDeleted.map((rec: any) => rec.id);

          const result = await supabase
            .from('dds_participations')
            .delete()
            .in('id', idsToDelete);

          if (result.error) {
            console.error('Error deleting from dds_participations:', result.error);
            hasRealErrors = true;
          } else {
            // For delete operations, the data field might be null, but the operation succeeded
            // We consider the deletion successful if no error occurred
            console.log('Registros deletados com sucesso');
            totalDeleted += idsToDelete.length; // We're deleting by IDs, so this many records were targeted
          }
        }
      } catch (participationsError: any) {
        console.error('Error in dds_participations operations:', participationsError);
        hasRealErrors = true;
      }

      // Show success if records were deleted, error if there were real errors and no deletions
      if (!hasRealErrors || totalDeleted > 0) {
        // If we successfully deleted some records, show success regardless of other errors
        toast.success(`Lista de presença limpa com sucesso! ${totalDeleted} registros removidos.`);
      } else {
        // Only show error if no records were deleted AND there were real errors
        toast.error('Ocorreu um erro durante a limpeza. Verifique o console para detalhes.');
      }

      setAttendances([]); // Clear the local state
      setIsClearConfirmationOpen(false); // Close the confirmation dialog

      // Reload the data to refresh the UI
      await loadReportsData();
    } catch (error: any) {
      console.error('Erro ao limpar lista de presença:', error);
      toast.error('Erro ao limpar lista de presença: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Relatórios</CardTitle>
          <CardDescription>Visualize feedbacks e lista de presença</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              <p className="mt-2 text-muted-foreground">Carregando relatórios...</p>
            </div>
          ) : (
            <Tabs defaultValue="feedback" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="feedback">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Feedbacks
                </TabsTrigger>
                <TabsTrigger value="attendance">
                  <UsersIcon className="w-4 h-4 mr-2" />
                  Lista de Presença
                </TabsTrigger>
              </TabsList>

              {/* 🎯 PRIMEIRO E ÚNICO BLOCO DE CONTENT PARA 'attendance' */}
              <TabsContent value="attendance" className="space-y-4">
                <div className="flex flex-wrap gap-2 mb-4">
                  <Button type="button" onClick={exportarPDF} variant="outline">
                    📄 Exportar PDF
                  </Button>
                  <Button type="button" onClick={enviarPorEmail} variant="outline">
                    📧 Enviar por E-mail
                  </Button>
                  <Button type="button" onClick={confirmarLimparLista} variant="outline" className="bg-destructive hover:bg-destructive/90 text-white">
                    🗑️ Limpar Lista
                  </Button>
                </div>

                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Funcionário</TableHead>
                        <TableHead>Setor</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Assinatura</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendances.length > 0 ? (
                        attendances.map((attendance) => (
                          <TableRow
                            key={attendance.id}
                            className="cursor-pointer hover:bg-accent/20"
                            onClick={() => {
                              setSelectedAttendance(attendance);
                              setIsAttendanceModalOpen(true);
                            }}
                          >
                            <TableCell className="font-medium">{attendance.employee_name}</TableCell>
                            <TableCell>{attendance.sector}</TableCell>
                            <TableCell>{new Date(attendance.training_date).toLocaleDateString('pt-BR')}</TableCell>
                            <TableCell>
                              <Badge className="bg-success/10 text-success">
                                Presente
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {attendance.signature_data ? (
                                <img
                                  src={attendance.signature_data}
                                  alt="Assinatura do funcionário"
                                  className="max-w-[80px] max-h-[40px] border border-gray-300 rounded"
                                />
                              ) : (
                                <span className="text-muted-foreground text-sm">N/A</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            Nenhuma lista de presença encontrada
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* 🎯 BLOCO DE CONTENT PARA 'feedback' */}
              <TabsContent value="feedback" className="space-y-4">
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Autor</TableHead>
                        <TableHead>Mensagem</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {feedbacks.length > 0 ? (
                        feedbacks.map((feedback) => (
                          <TableRow
                            key={feedback.id}
                            className="cursor-pointer hover:bg-accent/20"
                            onClick={() => {
                              setSelectedFeedback(feedback);
                              setIsFeedbackModalOpen(true);
                            }}
                          >
                            <TableCell>{getFeedbackBadge(feedback.type)}</TableCell>
                            <TableCell>
                              {feedback.isAnonymous ? (
                                <span className="text-muted-foreground italic">Anônimo</span>
                              ) : (
                                feedback.employee_name || feedback.author
                              )}
                            </TableCell>
                            <TableCell className="max-w-md">{feedback.message}</TableCell>
                            <TableCell>{new Date(feedback.created_at).toLocaleDateString('pt-BR')}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                            Nenhum feedback encontrado
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* O BLOCO DUPLICADO DE 'attendance' FOI REMOVIDO DAQUI */}

            </Tabs>
          )}
        </CardContent>
      </Card>

      {/* Modal para detalhes da presença */}
      <Dialog open={isAttendanceModalOpen} onOpenChange={setIsAttendanceModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes da Presença</DialogTitle>
          </DialogHeader>

          {selectedAttendance && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium text-muted-foreground">Nome Completo</h3>
                  <p className="text-lg">{selectedAttendance.employee_name}</p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">Matrícula/RE</h3>
                  <p className="text-lg">{selectedAttendance.employee_registration}</p>
                </div>
                {selectedAttendance.document && (
                  <div>
                    <h3 className="font-medium text-muted-foreground">Documento</h3>
                    <p className="text-lg">{selectedAttendance.document}</p>
                  </div>
                )}
                {selectedAttendance.company && (
                  <div>
                    <h3 className="font-medium text-muted-foreground">Empresa</h3>
                    <p className="text-lg">{selectedAttendance.company}</p>
                  </div>
                )}
                <div>
                  <h3 className="font-medium text-muted-foreground">Setor</h3>
                  <p className="text-lg">{selectedAttendance.sector}</p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">Data/Hora</h3>
                  <p className="text-lg">
                    {new Date(selectedAttendance.training_date).toLocaleDateString('pt-BR')}
                    {' '}às{' '}
                    {new Date(selectedAttendance.training_date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-medium text-muted-foreground mb-2">Assinatura Digital</h3>
                {selectedAttendance.signature_data ? (
                  <div className="border rounded p-2 inline-block">
                    <img
                      src={selectedAttendance.signature_data}
                      alt="Assinatura do funcionário"
                      className="max-w-[300px] max-h-[150px] border border-gray-300 rounded"
                    />
                  </div>
                ) : (
                  <p className="text-muted-foreground">Nenhuma assinatura registrada</p>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button onClick={() => setIsAttendanceModalOpen(false)}>Fechar</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal para detalhes do feedback */}
      <Dialog open={isFeedbackModalOpen} onOpenChange={setIsFeedbackModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes do Feedback</DialogTitle>
          </DialogHeader>

          {selectedFeedback && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground">Tipo do Feedback</div>
                  <div className="font-medium">{getFeedbackBadge(selectedFeedback.type)}</div>
                </div>
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground">Data</div>
                  <div className="font-medium">{new Date(selectedFeedback.created_at).toLocaleDateString('pt-BR')} às {new Date(selectedFeedback.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="font-medium">
                    <Badge variant="outline" className="capitalize">
                      {selectedFeedback.isAnonymous ? 'Anônimo' : 'Identificado'}
                    </Badge>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm text-muted-foreground">Autor</div>
                <div className="font-medium">
                  {selectedFeedback.isAnonymous ? (
                    <span className="text-muted-foreground italic">Anônimo</span>
                  ) : (
                    selectedFeedback.employee_name || selectedFeedback.author || 'Funcionário'
                  )}
                </div>
              </div>

              <div>
                <div className="text-sm text-muted-foreground">Mensagem</div>
                <div className="mt-2 p-4 bg-muted rounded-lg border">
                  <p className="whitespace-pre-wrap">{selectedFeedback.message}</p>
                </div>
              </div>

              <div className="flex justify-end pt-4 gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsFeedbackModalOpen(false)}
                >
                  Fechar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de confirmação para limpar lista */}
      <Dialog open={isClearConfirmationOpen} onOpenChange={setIsClearConfirmationOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Limpeza da Lista</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground">
              Tem certeza que deseja limpar toda a lista de presença? Esta ação não pode ser desfeita e removerá permanentemente todos os registros de presença manual do banco de dados (não afetará registros de DDS diário que aparecem na Gestão de DDS).
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setIsClearConfirmationOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={limparLista}
            >
              Confirmar Limpeza
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Reports;