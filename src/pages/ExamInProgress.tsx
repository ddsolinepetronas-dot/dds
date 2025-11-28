import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Question {
  id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
}

const ExamInProgress = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [timeLeft, setTimeLeft] = useState(20 * 60); // 20 minutes in seconds
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({}); // Changed to string for answer selection
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [examInfo, setExamInfo] = useState<any>(null);

  useEffect(() => {
    loadExamAndQuestions();
  }, [examId]);

  const loadExamAndQuestions = async () => {
    try {
      // First, get the exam session info
      const { data: session, error: sessionError } = await supabase
        .from('dds_sessions')
        .select('title, questions_to_draw, passing_score')
        .eq('id', examId)
        .single();

      if (sessionError) throw sessionError;
      if (!session) throw new Error('Exam session not found');

      setExamInfo(session);

      // Get questions for this session
      const { data: sessionQuestions, error: questionsError } = await supabase
        .from('dds_questions')
        .select('*')
        .eq('dds_session_id', examId)
        .order('created_at', { ascending: true });

      if (questionsError) throw questionsError;

      if (sessionQuestions.length === 0) {
        throw new Error('Nenhuma questão disponível para esta prova');
      }

      // Shuffle questions and take the specified number
      const shuffled = [...sessionQuestions].sort(() => Math.random() - 0.5);
      const selectedQuestions = shuffled.slice(0, Math.min((session as any)?.questions_to_draw || 5, sessionQuestions.length));

      setQuestions(selectedQuestions);
    } catch (error: any) {
      console.error('Error loading exam and questions:', error);
      toast.error('Erro ao carregar a prova: ' + error.message);
      navigate('/exam');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && questions.length === 0) {
      toast.error('Nenhuma questão disponível para esta prova');
      navigate('/exam');
    }
  }, [isLoading, questions, navigate]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (value: string) => {
    setAnswers({ ...answers, [currentQuestionIndex]: value });
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast.error('Usuário não autenticado');
      return;
    }

    // Calculate results
    let correctAnswers = 0;
    const results = [];

    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      const userAnswer = answers[i];
      const isCorrect = userAnswer === question.correct_answer;

      if (isCorrect) {
        correctAnswers++;
      }

      results.push({
        question_id: question.id,
        user_answer: userAnswer,
        correct_answer: question.correct_answer,
        is_correct: isCorrect
      });
    }

    const percentage = (correctAnswers / questions.length) * 100;
    const passed = percentage >= examInfo.passing_score;

    // Save results to database
    try {
      // First, get user's profile data to include in participation
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('registration, sector, position')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      // Save participation to database
      const { data: participation, error: participationError } = await (supabase
        .from('dds_participations') as any)
        .insert([{
          dds_session_id: examId,
          user_id: user.id,
          employee_name: user.name || 'Unknown',
          employee_registration: (profile as any)?.registration || '',
          sector: (profile as any)?.sector || '',
          position: (profile as any)?.position || '',
          score: percentage,
          passing_score: examInfo.passing_score,
          passed: passed,
          signature_data: '', // Will be added later when signature is provided
          completed_at: new Date().toISOString(),
        }])
        .select('id') // Return the ID of the inserted record
        .single();

      if (participationError) throw participationError;

      if (!participation) throw new Error('Failed to create participation record');

      // Save individual answers to dds_answers
      for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        const result = results[i];

        const { error: answerError } = await (supabase
          .from('dds_answers') as any)
          .insert([{
            participation_id: participation.id, // Now we have the participation ID
            question_id: question.id,
            selected_answer: result.user_answer || '',
            is_correct: result.is_correct,
            answered_at: new Date().toISOString(),
          }]);

        if (answerError) throw answerError;
      }

      toast.success('Prova finalizada com sucesso!');
    } catch (error: any) {
      console.error('Error saving exam results:', error);
      toast.error('Erro ao salvar os resultados da prova: ' + error.message);
    }

    navigate('/exam-results', { state: { score: percentage, passed, examInfo } });
  };

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary/30 flex items-center justify-center">
        <Card>
          <CardContent className="p-8">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-4"></div>
              <p>Carregando prova...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-secondary/30 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Nenhuma questão disponível</h3>
            <p className="text-muted-foreground mb-4">
              Não há questões disponíveis para esta prova.
            </p>
            <Button onClick={() => navigate('/exam')}>Voltar às Provas</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Create options array from question fields
  const options = [
    { value: 'A', text: currentQuestion.option_a },
    { value: 'B', text: currentQuestion.option_b },
    { value: 'C', text: currentQuestion.option_c },
    { value: 'D', text: currentQuestion.option_d },
  ];

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="bg-card border-b border-border shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Clock className="w-5 h-5 text-primary" />
              <span className={`text-lg font-bold ${timeLeft < 300 ? 'text-destructive' : 'text-foreground'}`}>
                {formatTime(timeLeft)}
              </span>
              {timeLeft < 300 && (
                <AlertTriangle className="w-5 h-5 text-destructive animate-pulse" />
              )}
            </div>
            <div className="text-sm text-muted-foreground">
              Questão {currentQuestionIndex + 1} de {questions.length}
            </div>
          </div>
          <Progress value={progress} className="mt-2" />
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">
                {currentQuestion.question}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <RadioGroup
                value={answers[currentQuestionIndex]}
                onValueChange={handleAnswerChange}
              >
                {options.map((option) => (
                  <div key={option.value} className="flex items-center space-x-2 p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value={option.value} id={`option-${option.value}`} />
                    <Label htmlFor={`option-${option.value}`} className="flex-1 cursor-pointer">
                      <span className="font-semibold mr-2">{option.value}.</span> {option.text}
                    </Label>
                  </div>
                ))}
              </RadioGroup>

              <div className="flex justify-between gap-4 pt-4">
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentQuestionIndex === 0}
                >
                  Anterior
                </Button>
                <div className="flex gap-2">
                  {currentQuestionIndex === questions.length - 1 ? (
                    <Button onClick={handleSubmit} className="bg-primary">
                      Entregar Prova
                    </Button>
                  ) : (
                    <Button onClick={handleNext}>
                      Próxima
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default ExamInProgress;