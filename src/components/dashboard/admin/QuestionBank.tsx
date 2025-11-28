import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface Question {
  id: string;
  dds_session_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string; // A, B, C, ou D
}

interface DDSSession {
  id: string;
  title: string;
  sector: string;
}

const QuestionBank = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sessions, setSessions] = useState<DDSSession[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    dds_session_id: '',
    question: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_answer: 'A',
  });

  useEffect(() => {
    loadQuestionsAndSessions();
  }, []);

  const loadQuestionsAndSessions = async () => {
    try {
      setIsLoading(true);
      
      // Carregar todas as sessões DDS
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('dds_sessions')
        .select('id, title, sector')
        .order('created_at', { ascending: false });

      if (sessionsError) throw sessionsError;

      setSessions(sessionsData || []);

      // Carregar todas as perguntas
      const { data: questionsData, error: questionsError } = await supabase
        .from('dds_questions')
        .select('*')
        .order('created_at', { ascending: false });

      if (questionsError) throw questionsError;

      setQuestions(questionsData || []);
    } catch (error: any) {
      console.error('Error loading questions and sessions:', error);
      toast.error('Erro ao carregar perguntas e sessões: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingQuestion) {
        // Atualizar pergunta existente
        const { error } = await supabase
          .from('dds_questions')
          .update({
            dds_session_id: formData.dds_session_id,
            question: formData.question,
            option_a: formData.option_a,
            option_b: formData.option_b,
            option_c: formData.option_c,
            option_d: formData.option_d,
            correct_answer: formData.correct_answer,
          })
          .eq('id', editingQuestion.id);

        if (error) throw error;
        toast.success('Questão atualizada com sucesso!');
      } else {
        // Criar nova pergunta
        const { error } = await supabase
          .from('dds_questions')
          .insert([{
            dds_session_id: formData.dds_session_id,
            question: formData.question,
            option_a: formData.option_a,
            option_b: formData.option_b,
            option_c: formData.option_c,
            option_d: formData.option_d,
            correct_answer: formData.correct_answer,
          }]);

        if (error) throw error;
        toast.success('Questão adicionada com sucesso!');
      }

      // Recarregar dados
      await loadQuestionsAndSessions();
      setIsDialogOpen(false);
      setFormData({ 
        dds_session_id: '', 
        question: '', 
        option_a: '', 
        option_b: '', 
        option_c: '', 
        option_d: '', 
        correct_answer: 'A' 
      });
      setEditingQuestion(null);
    } catch (error: any) {
      console.error('Error saving question:', error);
      toast.error('Erro ao salvar questão: ' + error.message);
    }
  };

  const handleEdit = (question: Question) => {
    setEditingQuestion(question);
    setFormData({
      dds_session_id: question.dds_session_id,
      question: question.question,
      option_a: question.option_a,
      option_b: question.option_b,
      option_c: question.option_c,
      option_d: question.option_d,
      correct_answer: question.correct_answer,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover esta questão?')) return;

    try {
      const { error } = await supabase
        .from('dds_questions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      await loadQuestionsAndSessions();
      toast.success('Questão removida com sucesso!');
    } catch (error: any) {
      console.error('Error deleting question:', error);
      toast.error('Erro ao remover questão: ' + error.message);
    }
  };

  const sessionMap = new Map(sessions.map(session => [session.id, session]));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Banco de Questões</CardTitle>
              <CardDescription>Crie e gerencie as perguntas das provas por DDS</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { 
                  setEditingQuestion(null); 
                  setFormData({ 
                    dds_session_id: '', 
                    question: '', 
                    option_a: '', 
                    option_b: '', 
                    option_c: '', 
                    option_d: '', 
                    correct_answer: 'A' 
                  }); 
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Questão
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingQuestion ? 'Editar Questão' : 'Nova Questão'}</DialogTitle>
                  <DialogDescription>
                    {editingQuestion ? 'Atualize a questão' : 'Adicione uma nova questão ao banco'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="dds_session_id">Sessão DDS</Label>
                    <Select value={formData.dds_session_id} onValueChange={(value) => setFormData({ ...formData, dds_session_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a sessão DDS" />
                      </SelectTrigger>
                      <SelectContent>
                        {sessions.map((session) => (
                          <SelectItem key={session.id} value={session.id}>
                            {session.title} ({session.sector})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="question">Pergunta</Label>
                    <Input
                      id="question"
                      value={formData.question}
                      onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                      placeholder="Digite a pergunta..."
                      required
                    />
                  </div>
                  <div className="space-y-3">
                    <Label>Opções de Resposta</Label>
                    <Input
                      value={formData.option_a}
                      onChange={(e) => setFormData({ ...formData, option_a: e.target.value })}
                      placeholder="Opção A"
                      required
                    />
                    <Input
                      value={formData.option_b}
                      onChange={(e) => setFormData({ ...formData, option_b: e.target.value })}
                      placeholder="Opção B"
                      required
                    />
                    <Input
                      value={formData.option_c}
                      onChange={(e) => setFormData({ ...formData, option_c: e.target.value })}
                      placeholder="Opção C"
                      required
                    />
                    <Input
                      value={formData.option_d}
                      onChange={(e) => setFormData({ ...formData, option_d: e.target.value })}
                      placeholder="Opção D"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Resposta Correta</Label>
                    <RadioGroup value={formData.correct_answer} onValueChange={(value) => setFormData({ ...formData, correct_answer: value })}>
                      <div className="flex flex-col space-y-2">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="A" id="option-a" />
                          <Label htmlFor="option-a" className="cursor-pointer">Opção A: {formData.option_a}</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="B" id="option-b" />
                          <Label htmlFor="option-b" className="cursor-pointer">Opção B: {formData.option_b}</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="C" id="option-c" />
                          <Label htmlFor="option-c" className="cursor-pointer">Opção C: {formData.option_c}</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="D" id="option-d" />
                          <Label htmlFor="option-d" className="cursor-pointer">Opção D: {formData.option_d}</Label>
                        </div>
                      </div>
                    </RadioGroup>
                  </div>
                  <Button type="submit" className="w-full">
                    {editingQuestion ? 'Atualizar' : 'Adicionar'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              <p className="mt-2 text-muted-foreground">Carregando perguntas...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((question) => {
                const session = sessionMap.get(question.dds_session_id);
                return (
                  <Card key={question.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {session && (
                            <CardDescription className="text-xs mb-1">
                              {session.title} ({session.sector})
                            </CardDescription>
                          )}
                          <CardTitle className="text-base font-medium">{question.question}</CardTitle>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(question)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(question.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className={`text-sm p-2 rounded ${
                          question.correct_answer === 'A' ? 'bg-success/10 text-success font-medium' : 'bg-muted text-muted-foreground'
                        }`}>
                          A. {question.option_a} {question.correct_answer === 'A' && ' ✓'}
                        </div>
                        <div className={`text-sm p-2 rounded ${
                          question.correct_answer === 'B' ? 'bg-success/10 text-success font-medium' : 'bg-muted text-muted-foreground'
                        }`}>
                          B. {question.option_b} {question.correct_answer === 'B' && ' ✓'}
                        </div>
                        <div className={`text-sm p-2 rounded ${
                          question.correct_answer === 'C' ? 'bg-success/10 text-success font-medium' : 'bg-muted text-muted-foreground'
                        }`}>
                          C. {question.option_c} {question.correct_answer === 'C' && ' ✓'}
                        </div>
                        <div className={`text-sm p-2 rounded ${
                          question.correct_answer === 'D' ? 'bg-success/10 text-success font-medium' : 'bg-muted text-muted-foreground'
                        }`}>
                          D. {question.option_d} {question.correct_answer === 'D' && ' ✓'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default QuestionBank;
