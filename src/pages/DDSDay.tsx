import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ArrowLeft, Play, CheckCircle, XCircle } from 'lucide-react';

interface DDS {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
  questions_to_draw: number;
  passing_score: number;
}

interface DDSQuestion {
  id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
}

interface Participation {
  id: string;
  score: number;
  passed: boolean;
  completed_at: string;
  signature_data: string;
  employee_name?: string;
  employee_registration?: string;
  document?: string;
  company?: string;
  sector?: string;
}

interface DDSDayQuestionRef {
  id: string;
  dds_session_id: string;
  question_id: string;
  question_order: number;
  drawn_date: string;
  created_at: string;
  title?: string | null;
  description?: string | null;
  content_text?: string | null;
  video_url?: string | null;
}

// Função para converter URLs do YouTube em URLs compatíveis com iframe
const processYouTubeUrl = (url: string): string => {
  if (!url) return '';

  // Verifica se é uma URL do YouTube
  const youtubeRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&\n?#]+)/;
  const match = url.match(youtubeRegex);

  if (match) {
    const videoId = match[1];
    // Retorna a URL do YouTube em formato de embed com parâmetros de segurança
    return `https://www.youtube.com/embed/${videoId}?rel=0&showinfo=0&modestbranding=1`;
  }

  // Se não for URL do YouTube, retorna a URL original
  return url;
};

const DDSDay = () => {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1); // 1: Conteúdo, 2: Prova, 3: Assinatura
  const [dds, setDds] = useState<DDS | null>(null);
  const [dayQuestions, setDayQuestions] = useState<DDSDayQuestionRef[]>([]);
  const [questions, setQuestions] = useState<DDSQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [participation, setParticipation] = useState<Participation | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentRead, setContentRead] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [signature, setSignature] = useState('');
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [processCompleted, setProcessCompleted] = useState(false);

  // Presence information
  const [presenceInfo, setPresenceInfo] = useState({
    fullName: user?.email || 'Funcionário',
    registration: '',
    document: '',
    company: '',
    sector: 'Não informado',
  });

  const contentRef = useRef<HTMLDivElement>(null);

  // Fetch active DDS and user participation
  useEffect(() => {
    loadDDSData();

    // Cleanup interval
    return () => {
      if (timeSpentInterval) clearInterval(timeSpentInterval);
    };
  }, []);

  // Track time spent on content
  const [timeSpentInterval, setTimeSpentInterval] = useState<NodeJS.Timeout | null>(null);

  // Start timer when on content step
  useEffect(() => {
    if (currentStep === 1 && dds) {
      const interval = setInterval(() => {
        setTimeSpent(prev => prev + 1);
      }, 1000);
      setTimeSpentInterval(interval);

      return () => {
        if (interval) clearInterval(interval);
      };
    }
  }, [currentStep, dds]);

  // Initialize presence info with user data when user is available
  useEffect(() => {
    if (user && presenceInfo.fullName.includes('Funcionário')) {
      setPresenceInfo(prev => ({
        ...prev,
        fullName: user.name || user.email || prev.fullName
      }));
    }
  }, [user]);

  const loadDDSData = async () => {
    try {
      setLoading(true);

      // Load active DDS from dds_sessions to get the session ID
      const { data: ddsData, error: ddsError } = await supabase
        .from('dds_sessions')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1);

      if (ddsError) throw ddsError;

      if (ddsData && ddsData.length > 0) {
        const currentDDS = ddsData[0] as any;

        // First, try to load questions from dds_day_questions for today's date
        const today = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

        const { data: dayQuestionData, error: dayQuestionError } = await supabase
          .from('dds_day_questions')
          .select('*')
          .eq('dds_session_id', currentDDS.id)
          .eq('drawn_date', today)
          .order('question_order', { ascending: true });

        if (dayQuestionError) {
          console.error('Error loading day questions:', dayQuestionError);
        }

        setDayQuestions(dayQuestionData || []);

        // CRITICAL: The DDS content should come ONLY from dds_day_questions or default values
        // If there's content in dds_day_questions for today, use it, otherwise set defaults
        if (dayQuestionData && dayQuestionData.length > 0) {
          // Use the first entry that has content information
          const contentEntry = dayQuestionData.find(entry =>
            entry.title || entry.description || entry.content_text || entry.video_url
          ) || dayQuestionData[0];

          if (contentEntry) {
            // Set DDS content exclusively from dds_day_questions
            setDds({
              id: currentDDS.id,
              title: contentEntry.title || currentDDS.title || 'DDS do Dia',
              description: contentEntry.description || currentDDS.description || '',
              content_text: contentEntry.content_text || currentDDS.content_text || '',
              video_url: contentEntry.video_url || currentDDS.video_url || '',
              is_active: currentDDS.is_active,
              questions_to_draw: currentDDS.questions_to_draw,
              passing_score: currentDDS.passing_score
            });
          } else {
            // Fallback to session data if no content entry found in day questions
            setDds(currentDDS);
          }
        } else {
          // If no day questions found, we still need to set a default DDS
          // but we should ideally only use data from dds_day_questions
          // Since no day questions exist, we'll temporarily use session data
          // but the ideal behavior is that content is only shown if in dds_day_questions
          setDds(currentDDS);
        }

        if (user) {
          // First try to load from dds_participations to get score/status
          const { data: participationData, error: participationError } = await supabase
            .from('dds_participations')
            .select('*')
            .eq('user_id', user.id)
            .eq('dds_session_id', currentDDS.id)
            .maybeSingle();

          if (participationData) {
            setParticipation(participationData as Participation);
            setPresenceInfo({
              fullName: (participationData as any).employee_name || user?.email || 'Funcionário',
              registration: (participationData as any).employee_registration || '',
              document: '',
              company: '',
              sector: (participationData as any).sector || 'Não informado',
            });

            // If passed or completed, show signature step or final screen
            if ((participationData as any).passed) {
              setCurrentStep(3);
              setSignature((participationData as any).signature_data);
            }
            // If we have participation, we assume they are done or in progress.
            // If they failed but signed (which is now allowed), we should show the final screen if signature exists.
            if ((participationData as any).signature_data) {
              setProcessCompleted(true);
            }

          } else {
            // Fallback: Check dds_presence_day (if they only have presence but no participation record for some reason)
            const { data: presenceData, error: presenceError } = await (supabase
              .from('dds_presence_day') as any)
              .select('*')
              .eq('user_id', user.id)
              .eq('dds_session_id', currentDDS.id)
              .maybeSingle();

            if (presenceError && presenceError.code !== 'PGRST116') {
              throw presenceError;
            }

            if (presenceData) {
              // If presence found, user completed the process
              const pData = presenceData as any;

              // Try to get the actual participation data with score and passed status
              const { data: actualParticipation, error: partError } = await supabase
                .from('dds_participations')
                .select('*')
                .eq('user_id', user.id)
                .eq('dds_session_id', currentDDS.id)
                .maybeSingle();

              if (partError) {
                console.error('Error fetching actual participation data:', partError);
              }

              if (actualParticipation) {
                // Use the actual participation data with real score and status
                setParticipation({
                  id: actualParticipation.id,
                  score: actualParticipation.score,
                  passed: actualParticipation.passed,
                  completed_at: actualParticipation.completed_at,
                  signature_data: actualParticipation.signature_data || pData.signature_data,
                  employee_name: actualParticipation.employee_name || pData.employee_name,
                  employee_registration: actualParticipation.employee_registration || pData.employee_registration || undefined,
                  sector: actualParticipation.sector || pData.sector || undefined
                });
              } else {
                // Fallback to presence data with defaults (shouldn't normally happen if save process worked correctly)
                setParticipation({
                  id: pData.id,
                  score: 0, // Default to 0 if no participation record
                  passed: false, // Default to failed if no participation record
                  completed_at: pData.created_at,
                  signature_data: pData.signature_data,
                  employee_name: pData.employee_name,
                  employee_registration: pData.employee_registration || undefined,
                  sector: pData.sector || undefined
                });
              }

              // Populate presence info if available
              setPresenceInfo({
                fullName: pData.employee_name || user?.email || 'Funcionário',
                registration: pData.employee_registration || '',
                document: '',
                company: '',
                sector: pData.sector || 'Não informado',
              });

              // If user already passed (presence exists), they can see signature
              setCurrentStep(3);
              setSignature(pData.signature_data);
              setProcessCompleted(true);
            } else {
              // If no participation, start from content
              setCurrentStep(1);
            }
          }   // Set default info based on user if available
          if (user) {
            setPresenceInfo(prev => ({
              ...prev,
              fullName: user.name || user.email || 'Funcionário',
            }));
          }
        }
      } else {
        // No active DDS
        toast.error('Nenhum DDS ativo no momento');
      }
    } catch (error: any) {
      console.error('Error loading DDS data:', error);
      toast.error(`Erro ao carregar dados do DDS: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleContentScroll = () => {
    if (contentRef.current) {
      const element = contentRef.current;
      const scrollPercentage = (element.scrollTop + element.clientHeight) / element.scrollHeight;

      // Mark as read when scrolled to bottom (or close enough)
      if (scrollPercentage > 0.8 && !contentRead) {
        setContentRead(true);
      }
    }
  };

  // Check if content is scrollable on load
  useEffect(() => {
    if (currentStep === 1 && contentRef.current) {
      const element = contentRef.current;
      // If content fits in the container without scrolling, mark as read immediately
      if (element.scrollHeight <= element.clientHeight + 50) { // +50 tolerance
        setContentRead(true);
      }
    }
  }, [currentStep, dds]);

  const startTest = () => {
    if (!contentRead && timeSpent < 30) {
      toast.error('Por favor, leia todo o conteúdo antes de iniciar a prova');
      return;
    }

    loadQuestions();
    setCurrentStep(2);
  };

  const loadQuestions = async () => {
    if (!dds) return;

    try {
      // First, try to load questions from dds_day_questions for today's date
      const today = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

      const { data: dayQuestionRefs, error: dayQuestionError } = await supabase
        .from('dds_day_questions')
        .select('*')
        .eq('dds_session_id', dds.id)
        .eq('drawn_date', today)
        .order('question_order', { ascending: true });

      if (dayQuestionError) {
        console.error('Error loading day questions:', dayQuestionError);
        toast.error(`Erro ao carregar questões do dia: ${dayQuestionError.message}`);
        return;
      }

      if (dayQuestionRefs && dayQuestionRefs.length > 0) {
        // Load the actual question data based on the question IDs from dds_day_questions
        const questionIds = dayQuestionRefs.map(ref => ref.question_id);

        const { data: questionsData, error: questionsError } = await supabase
          .from('dds_questions')
          .select('*')
          .in('id', questionIds);

        if (questionsError) throw questionsError;

        // Create a map of question id to question data for efficient lookup
        const questionMap = new Map(questionsData.map(q => [q.id, q]));

        // Match the day questions order with actual question data
        const orderedQuestions = dayQuestionRefs
          .map(dayRef => questionMap.get(dayRef.question_id))
          .filter(Boolean) as DDSQuestion[];

        if (orderedQuestions.length > 0) {
          setQuestions(orderedQuestions);
          setAnswers({});
        } else {
          toast.error('Nenhuma questão disponível para este DDS hoje');
        }
      } else {
        // Fallback: Load all questions for this DDS and randomly select (old behavior)
        const { data: allQuestions, error: questionsError } = await supabase
          .from('dds_questions')
          .select('*')
          .eq('dds_session_id', dds.id);

        if (questionsError) throw questionsError;

        if (allQuestions && allQuestions.length > 0) {
          // Shuffle questions and take the required number
          const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
          const selectedQuestions = shuffled.slice(0, dds.questions_to_draw);

          setQuestions(selectedQuestions);
          setAnswers({});
        } else {
          toast.error('Nenhuma questão disponível para este DDS');
        }
      }
    } catch (error: any) {
      console.error('Error loading questions:', error);
      toast.error(`Erro ao carregar questões do DDS: ${error.message}`);
    }
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const submitTest = () => {
    if (!dds || questions.length === 0) return;

    // Calculate score
    let correctAnswers = 0;
    const results = [];

    for (const question of questions) {
      const userAnswer = answers[question.id];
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

    const score = (correctAnswers / questions.length) * 100;
    const passed = score >= dds.passing_score;

    // Save test results
    saveTestResults(score, passed, results);
  };

  const saveTestResults = async (score: number, passed: boolean, results: any[]) => {
    if (!user || !dds) return;

    // Just update state, don't save to DB yet (will save to dds_presence_day on signature)

    // Create a temporary participation object for state regardless of pass/fail
    setParticipation({
      id: 'temp-id',
      score: score,
      passed: passed,
      completed_at: new Date().toISOString(),
      signature_data: '',
      employee_name: presenceInfo.fullName
    });

    if (passed) {
      toast.success(`Prova concluída! Sua nota: ${score.toFixed(2)}% - APROVADO`);
    } else {
      toast.error(`Prova concluída! Sua nota: ${score.toFixed(2)}% - REPROVADO. Mas sua presença será registrada.`);
    }

    // Always move to signature step as requested
    setCurrentStep(3);
  };

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Drawing functions
  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Prevent scrolling on touch devices
    if ('touches' in e) {
      // e.preventDefault(); // React synthetic events might complain, but touch-none CSS handles most
    }

    setIsDrawing(true);

    // Get coordinates
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Prevent scrolling on touch devices
    if ('touches' in e && e.cancelable) {
      e.preventDefault();
    }

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (canvasRef.current) {
      setSignature(canvasRef.current.toDataURL());
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setSignature('');
        setProcessCompleted(false); // Reset completion state
      }
    }
  };

  const saveSignature = () => {
    if (!signature || signature === '') {
      toast.error('Por favor, forneça sua assinatura digital');
      return;
    }

    // Basic required fields validation - only require name and signature
    if (!presenceInfo.fullName) {
      toast.error('Por favor, preencha o nome completo antes de confirmar a presença');
      return;
    }

    // Save signature and presence info to participation
    updateParticipationWithSignature();
  };

  const updateParticipationWithSignature = async () => {
    console.log('Iniciando salvamento de assinatura...', {
      hasSignature: !!signature,
      hasDDS: !!dds,
      hasUser: !!user
    });

    if (!signature || !dds || !user) {
      const missing = [];
      if (!signature) missing.push('Assinatura');
      if (!dds) missing.push('Sessão DDS');
      if (!user) missing.push('Usuário');

      const msg = `Não é possível salvar: Dados faltando (${missing.join(', ')})`;
      console.error(msg);
      toast.error(msg);
      return;
    }

    try {
      // Insert into dds_presence_day
      const presenceData: any = {
        dds_session_id: dds.id,
        user_id: user.id,
        employee_name: presenceInfo.fullName,
        employee_registration: presenceInfo.registration,
        sector: presenceInfo.sector,
        signature_data: signature,
        presence_date: new Date().toISOString().split('T')[0] // Current date YYYY-MM-DD
      };

      console.log('Dados a serem salvos em dds_presence_day:', presenceData);

      // 1. Save to dds_presence_day (for admin list)
      const { data, error } = await supabase
        .from('dds_presence_day')
        .insert(presenceData as any)
        .select();

      if (error) {
        console.error('Erro retornado pelo Supabase (dds_presence_day):', error);
        throw error;
      }

      console.log('Sucesso ao salvar em dds_presence_day:', data);

      // 2. Save to dds_participations (for history/score) - USED BY REPORTS SECTION
      try {
        const participationData = {
          dds_session_id: dds.id,
          user_id: user.id,
          employee_name: presenceInfo.fullName,
          employee_registration: presenceInfo.registration,
          sector: presenceInfo.sector,
          score: participation?.score || 0,
          passing_score: dds.passing_score,
          passed: participation?.passed || false,
          signature_data: signature,
          completed_at: new Date().toISOString()
        };

        await (supabase.from('dds_participations') as any).insert(participationData);
        console.log('Sucesso ao salvar em dds_participations');
      } catch (partError) {
        console.error('Erro ao salvar em dds_participations (ignorado para não bloquear):', partError);
      }

      toast.success('Presença registrada com sucesso!');

      if (data && data[0]) {
        const pData = data[0] as any;
        setParticipation(prev => prev ? {
          ...prev,
          id: pData.id,
          signature_data: signature,
          employee_name: presenceInfo.fullName,
          employee_registration: presenceInfo.registration,
          document: presenceInfo.document,
          company: presenceInfo.company,
          sector: presenceInfo.sector
        } : null);
      }

      setProcessCompleted(true);
    } catch (error: any) {
      console.error('Error saving signature:', error);

      // Handle duplicate key error (user already signed today)
      if (error.code === '23505') {
        toast.success('Presença já registrada para hoje!');
        setProcessCompleted(true);

        // Try to fetch the existing record to update state
        try {
          const { data: existingData } = await (supabase
            .from('dds_presence_day') as any)
            .select('*')
            .eq('user_id', user.id)
            .eq('dds_session_id', dds.id)
            .eq('presence_date', new Date().toISOString().split('T')[0])
            .maybeSingle();

          if (existingData) {
            const pData = existingData as any;
            setParticipation(prev => prev ? {
              ...prev,
              id: pData.id,
              signature_data: pData.signature_data,
              employee_name: pData.employee_name,
              employee_registration: pData.employee_registration || undefined,
              sector: pData.sector || undefined
            } : null);
          }
        } catch (fetchError) {
          console.error('Error fetching existing record:', fetchError);
        }
        return;
      }

      toast.error(`Erro ao salvar assinatura: ${error.message}`);
      alert(`Erro detalhado ao salvar no banco: ${error.message}\nCódigo: ${error.code || 'N/A'}\nDetalhes: ${error.details || 'N/A'}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary/30 flex items-center justify-center">
        <Card>
          <CardContent className="p-8">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-4"></div>
              <p>Carregando DDS do dia...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!dds) {
    return (
      <div className="min-h-screen bg-secondary/30 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <XCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Nenhum DDS ativo</h3>
            <p className="text-muted-foreground mb-4">
              Não há nenhum DDS ativo no momento. Entre em contato com o administrador.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If process is fully completed in current session, show completion message
  if (processCompleted && participation) {
    return (
      <div className="min-h-screen bg-secondary/30">
        <header className="bg-card border-b border-border shadow-sm">
          <div className="container mx-auto px-4 py-4">
            <Button variant="ghost" onClick={() => window.history.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12">
          <div className="max-w-3xl mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CheckCircle className={`w-16 h-16 ${participation.passed ? 'text-green-500' : 'text-destructive'} mx-auto mb-4`} />
                <CardTitle className="text-2xl">DDS Concluído!</CardTitle>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p className="text-lg">
                  {participation.passed ? (
                    <>Parabéns! Você completou o DDS <strong>{dayQuestions.length > 0 && dayQuestions[0]?.title ? dayQuestions[0].title : dds?.title}</strong></>
                  ) : (
                    <>Você completou o DDS <strong>{dayQuestions.length > 0 && dayQuestions[0]?.title ? dayQuestions[0].title : dds?.title}</strong></>
                  )}
                </p>
                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                  <div className={`${participation.passed ? 'bg-success/10' : 'bg-destructive/10'} p-3 rounded-lg`}>
                    <p className="text-sm text-muted-foreground">Nota</p>
                    <p className="text-xl font-bold">{participation.score.toFixed(2)}%</p>
                  </div>
                  <div className={`${participation.passed ? 'bg-success/10' : 'bg-destructive/10'} p-3 rounded-lg`}>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <p className="text-xl font-bold">{participation.passed ? 'Aprovado' : 'Reprovado'}</p>
                  </div>
                </div>
                <div className="border rounded-lg p-4 max-w-xs mx-auto">
                  <p className="font-medium mb-2">Sua Assinatura:</p>
                  {signature.startsWith('data:image') ? (
                    <img src={signature} alt="Assinatura" className="w-full h-auto border-t pt-2" />
                  ) : (
                    <p className="text-lg font-bold border-t pt-2">{signature}</p>
                  )}
                </div>
                <p className="text-muted-foreground">
                  Data de conclusão: {new Date(participation.completed_at).toLocaleString('pt-BR')}
                </p>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Progress indicator */}
          <div className="flex justify-between items-center">
            <Badge variant={currentStep >= 1 ? "default" : "outline"}>
              Etapa 1: Conteúdo
            </Badge>
            <Badge variant={currentStep >= 2 ? "default" : "outline"}>
              Etapa 2: Prova
            </Badge>
            <Badge variant={currentStep >= 3 ? "default" : "outline"}>
              Etapa 3: Assinatura
            </Badge>
          </div>

          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {dayQuestions.length > 0 && dayQuestions[0]?.title ? dayQuestions[0].title : dds?.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Video player if video URL exists in day questions, fallback to DDS session */}
                {(dayQuestions.length > 0 && dayQuestions[0]?.video_url ? dayQuestions[0].video_url : dds?.video_url) && (
                  <div className="mb-6 aspect-video bg-black rounded-lg overflow-hidden">
                    <iframe
                      src={processYouTubeUrl(dayQuestions.length > 0 && dayQuestions[0]?.video_url ? dayQuestions[0].video_url! : dds?.video_url || '')}
                      title="Vídeo do DDS"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                      sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                    />
                  </div>
                )}

                <div
                  ref={contentRef}
                  className="h-96 overflow-y-auto border rounded-lg p-6 bg-white prose prose-sm max-w-none"
                  onScroll={handleContentScroll}
                >
                  {/* Display content from day questions if available, otherwise from DDS session */}
                  <div
                    className="prose prose-gray prose-p:my-2 prose-h1:text-lg prose-h1:font-bold prose-h2:text-base prose-h2:font-semibold prose-ul:my-2 prose-li:ml-4 prose-li:marker:text-primary max-w-none text-gray-700 leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html:
                        (dayQuestions.length > 0 && dayQuestions[0]?.content_text)
                          ? dayQuestions[0].content_text!
                          : (dayQuestions.length > 0 && dayQuestions[0]?.description)
                            ? dayQuestions[0].description!
                            : dds?.content_text || dds?.description || 'Conteúdo do DDS não disponível'
                    }}
                  />
                </div>

                <div className="flex flex-col items-center mt-6">
                  <p className="mb-4 text-center">
                    {contentRead
                      ? '✓ Conteúdo lido completamente'
                      : `Por favor, leia todo o conteúdo. Tempo decorrido: ${Math.floor(timeSpent / 60)}:${(timeSpent % 60).toString().padStart(2, '0')}. Tempo mínimo: 1 minuto.`
                    }
                  </p>
                  <Button
                    onClick={startTest}
                    disabled={!contentRead && timeSpent < 60}  // Change from 5 seconds to 60 seconds (1 minute)
                    className="flex items-center"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Iniciar Prova
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Prova - {dayQuestions.length > 0 && dayQuestions[0]?.title ? dayQuestions[0].title : dds?.title}</CardTitle>
                <p className="text-muted-foreground">
                  Responda às perguntas com base no conteúdo estudado.
                  Você precisa de {dds.passing_score}% para aprovação.
                </p>
              </CardHeader>
              <CardContent>
                {questions.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">Carregando perguntas...</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {questions.map((question, index) => (
                      <div key={question.id} className="border rounded-lg p-4">
                        <p className="font-medium mb-3">
                          <span className="mr-2">{index + 1}.</span> {question.question}
                        </p>
                        <RadioGroup
                          value={answers[question.id] || ''}
                          onValueChange={(value) => handleAnswerChange(question.id, value)}
                        >
                          <div className="flex flex-col space-y-2">
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="A" id={`q-${question.id}-a`} />
                              <Label htmlFor={`q-${question.id}-a`}>A: {question.option_a}</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="B" id={`q-${question.id}-b`} />
                              <Label htmlFor={`q-${question.id}-b`}>B: {question.option_b}</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="C" id={`q-${question.id}-c`} />
                              <Label htmlFor={`q-${question.id}-c`}>C: {question.option_c}</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="D" id={`q-${question.id}-d`} />
                              <Label htmlFor={`q-${question.id}-d`}>D: {question.option_d}</Label>
                            </div>
                          </div>
                        </RadioGroup>
                      </div>
                    ))}

                    <div className="flex justify-end pt-4">
                      <Button onClick={submitTest}>
                        Finalizar Prova
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {currentStep === 3 && (
            <Card>
              <CardHeader>
                <CardTitle>Confirmação de Presença - {dds.title}</CardTitle>
                <p className="text-muted-foreground">
                  Complete seu cadastro e assinatura digital para confirmar sua presença
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Presence information fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fullName">Nome Completo *</Label>
                      <Input
                        id="fullName"
                        value={presenceInfo.fullName}
                        onChange={(e) => setPresenceInfo(prev => ({
                          ...prev,
                          fullName: e.target.value
                        }))}
                        placeholder="Digite seu nome completo"
                      />
                    </div>
                    <div>
                      <Label htmlFor="registration">Matrícula/RE *</Label>
                      <Input
                        id="registration"
                        value={presenceInfo.registration}
                        onChange={(e) => setPresenceInfo(prev => ({
                          ...prev,
                          registration: e.target.value
                        }))}
                        placeholder="Digite sua matrícula"
                      />
                    </div>
                    <div>
                      <Label htmlFor="document">Documento (CPF/RG) *</Label>
                      <Input
                        id="document"
                        value={presenceInfo.document}
                        onChange={(e) => setPresenceInfo(prev => ({
                          ...prev,
                          document: e.target.value
                        }))}
                        placeholder="Digite seu documento"
                      />
                    </div>
                    <div>
                      <Label htmlFor="company">Empresa *</Label>
                      <Input
                        id="company"
                        value={presenceInfo.company}
                        onChange={(e) => setPresenceInfo(prev => ({
                          ...prev,
                          company: e.target.value
                        }))}
                        placeholder="Digite sua empresa"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="sector">Setor de Atuação *</Label>
                      <Input
                        id="sector"
                        value={presenceInfo.sector}
                        onChange={(e) => setPresenceInfo(prev => ({
                          ...prev,
                          sector: e.target.value
                        }))}
                        placeholder="Digite seu setor"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Assinatura Digital *</Label>
                    <div
                      className="border rounded-md mt-1 bg-white touch-none"
                      onMouseLeave={stopDrawing}
                    >
                      <canvas
                        ref={canvasRef}
                        width={500}
                        height={200}
                        className="w-full h-40 cursor-crosshair touch-none"
                        style={{ touchAction: 'none' }}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        tabIndex={-1}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Assine usando o mouse ou o dedo (em dispositivos móveis)
                    </p>
                    <div className="flex gap-2 mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearSignature}
                      >
                        Limpar Assinatura
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={saveSignature}
                      >
                        Salvar Assinatura
                      </Button>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button onClick={saveSignature}>
                      Salvar Assinatura e Confirmar Presença
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default DDSDay;