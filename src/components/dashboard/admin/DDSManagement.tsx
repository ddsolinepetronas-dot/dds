import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';

interface DDS {
  id: string;
  title: string;
  description?: string;
  content_text?: string;
  video_url?: string;
  is_active: boolean;
  created_at: string;
  questions_count?: number;
  questions_to_draw: number;
  passing_score: number;
}

interface DDSQuestion {
  id: string;
  dds_session_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  created_at: string;
}

interface DDSPresenceDay {
  id: string;
  dds_session_id: string;
  user_id: string;
  employee_name: string;
  employee_registration?: string;
  sector?: string;
  position?: string;
  signature_data: string;
  presence_date: string;
  created_at: string;
}

interface DDSDayQuestion {
  id: string;
  dds_session_id: string;
  question_id: string;
  question_order: number;
  drawn_date: string;
  created_at: string;
}

const DDSManagement = () => {
  const [ddsList, setDdsList] = useState<DDS[]>([]);
  const [questions, setQuestions] = useState<DDSQuestion[]>([]);
  const [selectedDDS, setSelectedDDS] = useState<DDS | null>(null);
  const [attendanceList, setAttendanceList] = useState<DDSPresenceDay[]>([]);
  const [dayQuestions, setDayQuestions] = useState<DDSDayQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'list' | 'attendance' | 'create' | 'questions'>('list');
  const [selectedAttendance, setSelectedAttendance] = useState<DDSPresenceDay | null>(null);
  const [isAttendanceDetailOpen, setIsAttendanceDetailOpen] = useState(false);
  const [isClearConfirmationOpen, setIsClearConfirmationOpen] = useState(false);

  // Form states
  const [newDds, setNewDds] = useState({
    title: '',
    content: '',
    questions_drawn: 5,
    passing_score: 80,
    sector: '',
    video_url: '',
    description: '',
    content_text: ''
  });
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_answer: 'A'
  });

  useEffect(() => {
    loadDDSData();
  }, []);

  const loadDDSData = async () => {
    try {
      setLoading(true);

      // Load DDS
      const { data: ddsData, error: ddsError } = await supabase
        .from('dds_sessions')
        .select('*')
        .order('created_at', { ascending: false });

      if (ddsError) throw ddsError;

      // Load questions for each DDS to count them
      const ddsWithQuestions = await Promise.all(ddsData.map(async (dds: any) => {
        const { count: questionCount } = await supabase
          .from('dds_questions')
          .select('*', { count: 'exact', head: true })
          .eq('dds_session_id', dds.id);

        return {
          ...dds,
          questions_count: questionCount
        };
      }));

      setDdsList(ddsWithQuestions);

      // Load all questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('dds_questions')
        .select('*')
        .order('created_at', { ascending: false });

      if (questionsError) throw questionsError;

      setQuestions(questionsData);

      // Load day questions
      const { data: dayQuestionsData, error: dayQuestionsError } = await supabase
        .from('dds_day_questions')
        .select('*')
        .order('question_order', { ascending: true });

      if (dayQuestionsError) throw dayQuestionsError;

      setDayQuestions(dayQuestionsData);

      // Load attendance data from dds_presence_day
      // Load attendance data from dds_presence_day
      let attendanceData = [];

      try {
        console.log('Tentando carregar dds_presence_day...');
        const { data: originalData, error: originalError } = await (supabase
          .from('dds_presence_day') as any)
          .select('*')
          .order('created_at', { ascending: false });

        if (originalError) {
          console.error('Erro ao carregar dds_presence_day:', originalError);
          toast.error(`Erro ao carregar presenças: ${originalError.message}`);
          attendanceData = [];
        } else {
          console.log('Dados carregados de dds_presence_day:', originalData);
          console.log('Quantidade de registros:', originalData?.length);
          attendanceData = originalData || [];

          if (attendanceData.length === 0) {
            // Tentar verificar se a tabela existe inserindo um registro fake e falhando (apenas para debug, não vamos fazer isso em prod)
            console.log('Nenhum registro encontrado. Verifique se a tabela existe e se há dados.');
          }
        }
      } catch (error: any) {
        console.error('Exceção ao carregar dds_presence_day:', error);
        toast.error(`Exceção ao carregar presenças: ${error.message}`);
        attendanceData = [];
      }

      setAttendanceList(attendanceData);
    } catch (error: any) {
      console.error('Error loading DDS data:', error);
      toast.error(`Erro ao carregar dados do DDS: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const createNewDDS = async () => {
    if (!newDds.title || (!newDds.content && !newDds.content_text)) {
      toast.error('Título e conteúdo são obrigatórios');
      return;
    }

    try {
      // First, create the DDS session
      const newDdsData: TablesInsert<'dds_sessions'> = {
        title: newDds.title,
        description: newDds.description || newDds.content,
        content_text: newDds.content_text,
        video_url: newDds.video_url,
        questions_to_draw: newDds.questions_drawn,
        passing_score: newDds.passing_score,
        sector: newDds.sector,
        is_active: false  // Initially inactive
      };

      const { data: ddsSessionData, error } = await supabase
        .from('dds_sessions')
        .insert(newDdsData as any)
        .select();

      if (error) throw error;

      // Get the newly created DDS session ID
      const ddsSessionId = ddsSessionData[0].id;
      const today = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

      // Try to find any existing questions for this DDS to link to
      const { data: questionsData } = await supabase
        .from('dds_questions')
        .select('id')
        .eq('dds_session_id', ddsSessionId)
        .limit(1);

      if (questionsData && questionsData.length > 0) {
        // If questions exist, create a dds_day_questions entry with the content
        const { error: dayQuestionError } = await supabase
          .from('dds_day_questions')
          .insert({
            dds_session_id: ddsSessionId,
            question_id: questionsData[0].id,
            question_order: 1,
            drawn_date: today,
            title: newDds.title,
            description: newDds.description || newDds.content,
            content_text: newDds.content_text,
            video_url: newDds.video_url
          });

        if (dayQuestionError) {
          console.error('Error creating day question with content:', dayQuestionError);
          toast.error('DDS criado, mas houve um erro ao salvar o conteúdo diário. Verifique se há questões criadas para este DDS.');
        } else {
          toast.success('DDS e conteúdo diário criados com sucesso!');
        }
      } else {
        // If no questions exist, still create a placeholder entry with content info
        // We'll create one entry that represents the content, using a single question or waiting for questions
        toast.success('DDS criado com sucesso. Adicione questões e publique o DDS para o dia para que o conteúdo seja exibido aos funcionários.');
      }

      setNewDds({
        title: '',
        content: '',
        questions_drawn: 5,
        passing_score: 80,
        sector: '',
        video_url: '',
        description: '',
        content_text: ''
      });
      loadDDSData();
    } catch (error: any) {
      console.error('Error creating DDS:', error);
      toast.error(`Erro ao criar DDS: ${error.message}`);
    }
  };

  const addQuestionToDDS = async () => {
    if (!selectedDDS || !newQuestion.question) {
      toast.error('Selecione um DDS e preencha a pergunta');
      return;
    }

    try {
      const newQuestionData: TablesInsert<'dds_questions'> = {
        dds_session_id: selectedDDS.id,
        question: newQuestion.question,
        option_a: newQuestion.option_a,
        option_b: newQuestion.option_b,
        option_c: newQuestion.option_c,
        option_d: newQuestion.option_d,
        correct_answer: newQuestion.correct_answer
      };

      const { error } = await supabase
        .from('dds_questions')
        .insert(newQuestionData as any);

      if (error) throw error;

      toast.success('Pergunta adicionada com sucesso');
      setNewQuestion({
        question: '',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_answer: 'A'
      });
      loadDDSData(); // Reload to update question count
    } catch (error: any) {
      console.error('Error adding question:', error);
      toast.error(`Erro ao adicionar pergunta: ${error.message}`);
    }
  };

  const toggleDDSActive = async (id: string, currentActive: boolean) => {
    try {
      if (!currentActive) {
        // When activating, also create or update the day questions entry
        const today = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

        // Get the DDS session details to get the content info
        const { data: ddsData, error: ddsError } = await supabase
          .from('dds_sessions')
          .select('title, description, content_text, video_url')
          .eq('id', id)
          .single();

        if (ddsError) throw ddsError;

        // Check if questions exist for this DDS
        const { data: questionsData, error: questionsError } = await supabase
          .from('dds_questions')
          .select('id')
          .eq('dds_session_id', id)
          .limit(1);

        if (questionsError) throw questionsError;

        if (questionsData && questionsData.length > 0) {
          // If questions exist, update or create the day questions entry with content
          const { error: dayQuestionError } = await supabase
            .from('dds_day_questions')
            .upsert({
              dds_session_id: id,
              question_id: questionsData[0].id,
              question_order: 1,
              drawn_date: today,
              title: ddsData.title,
              description: ddsData.description,
              content_text: ddsData.content_text,
              video_url: ddsData.video_url
            });

          if (dayQuestionError) {
            console.error('Error updating day question with content:', dayQuestionError);
            toast.error('DDS ativado, mas houve um erro ao atualizar o conteúdo diário.');
          }
        }
      }

      const { error } = await (supabase
        .from('dds_sessions') as any)
        .update({ is_active: !currentActive })
        .eq('id', id);

      if (error) throw error;

      toast.success(`DDS ${!currentActive ? 'ativado' : 'desativado'} com sucesso`);
      loadDDSData();
    } catch (error: any) {
      console.error('Error toggling DDS:', error);
      toast.error(`Erro ao alternar status do DDS: ${error.message}`);
    }
  };

  const getStatusVariant = (isActive: boolean) => {
    return isActive ? 'default' : 'secondary';
  };

  const confirmarLimparLista = () => {
    setIsClearConfirmationOpen(true);
  };

  const limparListaPresencas = async () => {
    try {
      setLoading(true);

      // Clear attendance data from dds_presence_day table
      const { error } = await supabase
        .from('dds_presence_day')
        .delete()
        .not('id', 'is', null); // This condition ensures we delete all records

      if (error) {
        throw error;
      }

      toast.success('Lista de presenças do DDS limpa com sucesso!');
      setAttendanceList([]); // Clear the local state
      setIsClearConfirmationOpen(false); // Close the confirmation dialog

      // Reload the data to refresh the UI
      await loadDDSData();
    } catch (error: any) {
      console.error('Erro ao limpar lista de presenças do DDS:', error);
      toast.error('Erro ao limpar lista de presenças: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const abrirDetalhesPresenca = (attendance: DDSPresenceDay) => {
    setSelectedAttendance(attendance);
    setIsAttendanceDetailOpen(true);
  };


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Gestão de DDS</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'list' | 'attendance' | 'create' | 'questions')}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="list">Listagem de DDS</TabsTrigger>
              <TabsTrigger value="attendance">Presenças DDS</TabsTrigger>
              <TabsTrigger value="create">Criar Novo DDS</TabsTrigger>
              <TabsTrigger value="questions">Banco de Questões</TabsTrigger>
            </TabsList>

            <TabsContent value="attendance">
              <div className="mb-4 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={confirmarLimparLista}
                  className="bg-destructive hover:bg-destructive/90 text-white"
                >
                  🗑️ Limpar Lista
                </Button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Funcionário</TableHead>
                      <TableHead>Matrícula</TableHead>
                      <TableHead>DDS</TableHead>
                      <TableHead>Setor</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Assinatura</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center">
                          Carregando presenças...
                        </TableCell>
                      </TableRow>
                    ) : attendanceList.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground">
                          Nenhuma presença registrada
                        </TableCell>
                      </TableRow>
                    ) : (
                      attendanceList.map((attendance) => {
                        const dds = ddsList.find(dds => dds.id === attendance.dds_session_id);
                        return (
                          <TableRow
                            key={attendance.id}
                            className="cursor-pointer hover:bg-accent/20"
                            onClick={() => abrirDetalhesPresenca(attendance)}
                          >
                            <TableCell className="font-medium">{attendance.employee_name}</TableCell>
                            <TableCell>{attendance.employee_registration || 'N/A'}</TableCell>
                            <TableCell>{dds?.title || 'DDS Desconhecido'}</TableCell>
                            <TableCell>{attendance.sector || 'N/A'}</TableCell>
                            <TableCell>
                              {new Date(attendance.created_at).toLocaleString('pt-BR')}
                            </TableCell>
                            <TableCell>
                              {attendance.signature_data && (
                                <img
                                  src={attendance.signature_data}
                                  alt="Assinatura do participante"
                                  className="max-w-[100px] max-h-[50px] border border-gray-300 rounded"
                                />
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="list">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Conteúdo</TableHead>
                      <TableHead>Questões</TableHead>
                      <TableHead>Sorteadas</TableHead>
                      <TableHead>Nota Mínima</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center">
                          Carregando DDS...
                        </TableCell>
                      </TableRow>
                    ) : ddsList.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground">
                          Nenhum DDS cadastrado
                        </TableCell>
                      </TableRow>
                    ) : (
                      ddsList.map((dds) => (
                        <TableRow key={dds.id}>
                          <TableCell className="font-medium">{dds.title}</TableCell>
                          <TableCell className="max-w-xs truncate">{dds.description || dds.content_text || 'N/A'}</TableCell>
                          <TableCell>{dds.questions_count || 0}</TableCell>
                          <TableCell>{dds.questions_to_draw}</TableCell>
                          <TableCell>{dds.passing_score}%</TableCell>
                          <TableCell>
                            <Badge variant={getStatusVariant(dds.is_active)}>
                              {dds.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant={dds.is_active ? "outline" : "default"}
                                onClick={() => toggleDDSActive(dds.id, dds.is_active)}
                              >
                                {dds.is_active ? 'Desativar' : 'Ativar'}
                              </Button>
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSelectedDDS(dds)}
                                  >
                                    Gerenciar Questões
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                                  <DialogHeader>
                                    <DialogTitle>Gerenciar Questões - {dds.title}</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div className="grid grid-cols-1 gap-4">
                                      <div className="space-y-2">
                                        <Label htmlFor="question">Pergunta</Label>
                                        <Textarea
                                          id="question"
                                          value={newQuestion.question}
                                          onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                                          placeholder="Digite a pergunta..."
                                          rows={2}
                                        />
                                      </div>

                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                          <Label htmlFor="option_a">Alternativa A</Label>
                                          <Input
                                            id="option_a"
                                            value={newQuestion.option_a}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, option_a: e.target.value })}
                                            placeholder="Alternativa A"
                                          />
                                        </div>
                                        <div className="space-y-2">
                                          <Label htmlFor="option_b">Alternativa B</Label>
                                          <Input
                                            id="option_b"
                                            value={newQuestion.option_b}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, option_b: e.target.value })}
                                            placeholder="Alternativa B"
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                          <Label htmlFor="option_c">Alternativa C</Label>
                                          <Input
                                            id="option_c"
                                            value={newQuestion.option_c}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, option_c: e.target.value })}
                                            placeholder="Alternativa C"
                                          />
                                        </div>
                                        <div className="space-y-2">
                                          <Label htmlFor="option_d">Alternativa D</Label>
                                          <Input
                                            id="option_d"
                                            value={newQuestion.option_d}
                                            onChange={(e) => setNewQuestion({ ...newQuestion, option_d: e.target.value })}
                                            placeholder="Alternativa D"
                                          />
                                        </div>
                                      </div>

                                      <div className="space-y-2">
                                        <Label htmlFor="correct_answer">Resposta Correta</Label>
                                        <Select
                                          value={newQuestion.correct_answer}
                                          onValueChange={(value) => setNewQuestion({ ...newQuestion, correct_answer: value })}
                                        >
                                          <SelectTrigger>
                                            <SelectValue placeholder="Selecione a resposta correta" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="A">A</SelectItem>
                                            <SelectItem value="B">B</SelectItem>
                                            <SelectItem value="C">C</SelectItem>
                                            <SelectItem value="D">D</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>

                                      <Button
                                        onClick={addQuestionToDDS}
                                        className="w-full"
                                      >
                                        Adicionar Questão
                                      </Button>
                                    </div>

                                    <div className="border rounded-lg p-4">
                                      <h3 className="font-medium mb-2">Questões Cadastradas</h3>
                                      {questions.filter(q => q.dds_session_id === dds.id).length === 0 ? (
                                        <p className="text-muted-foreground">Nenhuma questão cadastrada</p>
                                      ) : (
                                        <div className="space-y-2 max-h-60 overflow-y-auto">
                                          {questions
                                            .filter(q => q.dds_session_id === dds.id)
                                            .map((question) => (
                                              <div key={question.id} className="border rounded p-2">
                                                <p className="font-medium">{question.question}</p>
                                                <div className="text-sm text-muted-foreground">
                                                  A: {question.option_a} | B: {question.option_b} |
                                                  C: {question.option_c} | D: {question.option_d} |
                                                  Correta: {question.correct_answer}
                                                </div>
                                              </div>
                                            ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="create">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sector">Setor</Label>
                    <Select value={newDds.sector} onValueChange={(value) => setNewDds({ ...newDds, sector: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o setor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="portaria1">Portaria 1</SelectItem>
                        <SelectItem value="portaria2">Portaria 2</SelectItem>
                        <SelectItem value="balanca">Balança 1 e 2</SelectItem>
                        <SelectItem value="cftv">Central de CFTV</SelectItem>
                        <SelectItem value="vigilancia">Vigilância</SelectItem>
                        <SelectItem value="ssma">SSMA (Saúde, Segurança e Meio Ambiente)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="title">Título</Label>
                    <Input
                      id="title"
                      value={newDds.title}
                      onChange={(e) => setNewDds({ ...newDds, title: e.target.value })}
                      placeholder="Ex: Módulo 1 - Fundamentos de Segurança do Trabalho"
                    />
                    <p className="text-xs text-muted-foreground">
                      Título do conteúdo de DDS
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descrição</Label>
                  <Input
                    id="description"
                    value={newDds.description}
                    onChange={(e) => setNewDds({ ...newDds, description: e.target.value })}
                    placeholder="Ex: Política de SSMA"
                  />
                  <p className="text-xs text-muted-foreground">
                    Descrição resumida do conteúdo
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="video_url">URL do Vídeo</Label>
                  <Input
                    id="video_url"
                    value={newDds.video_url}
                    onChange={(e) => setNewDds({ ...newDds, video_url: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                  <p className="text-xs text-muted-foreground">
                    Insira URLs do YouTube ou Vimeo. Ex: https://www.youtube.com/watch?v=XXX
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="content_text">Conteúdo Textual</Label>
                  <Textarea
                    id="content_text"
                    value={newDds.content_text}
                    onChange={(e) => setNewDds({ ...newDds, content_text: e.target.value })}
                    placeholder="Descreva os procedimentos e informações importantes..."
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="questions_drawn">Quantidade de Questões</Label>
                    <Input
                      id="questions_drawn"
                      type="number"
                      value={newDds.questions_drawn}
                      onChange={(e) => setNewDds({ ...newDds, questions_drawn: parseInt(e.target.value) || 5 })}
                      min="1"
                      max="50"
                    />
                    <p className="text-xs text-muted-foreground">
                      Número de questões a serem sorteadas na prova
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="passing_score">Nota de Corte (%)</Label>
                    <Input
                      id="passing_score"
                      type="number"
                      value={newDds.passing_score}
                      onChange={(e) => setNewDds({ ...newDds, passing_score: parseInt(e.target.value) || 80 })}
                      min="1"
                      max="100"
                    />
                    <p className="text-xs text-muted-foreground">
                      Percentual necessário para aprovação
                    </p>
                  </div>
                </div>

                <Button onClick={createNewDDS} className="w-full">
                  Criar Novo DDS
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="questions">
              <div className="border rounded-lg p-4">
                <h3 className="font-medium mb-2">Todas as Questões Cadastradas</h3>
                {questions.length === 0 ? (
                  <p className="text-muted-foreground">Nenhuma questão cadastrada</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {questions.map((question) => {
                      const dds = ddsList.find(d => d.id === question.dds_session_id);
                      return (
                        <div key={question.id} className="border rounded p-2">
                          <p className="font-medium">{question.question}</p>
                          <div className="text-sm">
                            <p className="text-muted-foreground">
                              DDS: {dds?.title || question.dds_session_id} |
                              A: {question.option_a} | B: {question.option_b} |
                              C: {question.option_c} | D: {question.option_d} |
                              Correta: {question.correct_answer}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Modal para detalhes da presença */}
      <Dialog open={isAttendanceDetailOpen} onOpenChange={setIsAttendanceDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes da Presença</DialogTitle>
          </DialogHeader>

          {selectedAttendance && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium text-muted-foreground">Nome Completo</h3>
                  <p className="text-lg">{selectedAttendance.employee_name}</p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">Matrícula/RE</h3>
                  <p className="text-lg">{selectedAttendance.employee_registration || 'N/A'}</p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">Setor</h3>
                  <p className="text-lg">{selectedAttendance.sector || 'N/A'}</p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">Data/Hora</h3>
                  <p className="text-lg">
                    {new Date(selectedAttendance.created_at).toLocaleString('pt-BR')}
                  </p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">Data da Presença</h3>
                  <p className="text-lg">{new Date(selectedAttendance.presence_date).toLocaleDateString('pt-BR')}</p>
                </div>
                <div>
                  <h3 className="font-medium text-muted-foreground">ID do DDS</h3>
                  <p className="text-lg font-mono text-sm">{selectedAttendance.dds_session_id}</p>
                </div>
              </div>

              <div>
                <h3 className="font-medium text-muted-foreground mb-2">Assinatura Digital</h3>
                {selectedAttendance.signature_data ? (
                  <div className="border rounded p-2 inline-block">
                    <img
                      src={selectedAttendance.signature_data}
                      alt="Assinatura do participante"
                      className="max-w-[300px] max-h-[150px] border border-gray-300 rounded"
                    />
                  </div>
                ) : (
                  <p className="text-muted-foreground">Nenhuma assinatura registrada</p>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button onClick={() => setIsAttendanceDetailOpen(false)}>Fechar</Button>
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
              Tem certeza que deseja limpar toda a lista de presenças do DDS? Esta ação não pode ser desfeita e removerá permanentemente todos os registros do banco de dados.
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
              onClick={limparListaPresencas}
            >
              Confirmar Limpeza
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DDSManagement;