import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Module {
  name: string;
  topics: Topic[];
}

interface Topic {
  id: string;
  title: string;
  module: string;
  videoUrl: string;
  content: string;
}

const TrainingContent = () => {
  const { sectorId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [modules, setModules] = useState<Module[]>([]);
  const [allTopics, setAllTopics] = useState<Topic[]>([]);
  const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTrainingContent();
  }, [sectorId]);

  const loadTrainingContent = async () => {
    try {
      setIsLoading(true);

      console.log('Loading training content for sector:', sectorId);

      // Get active training sessions for this sector
      const { data: sessions, error, count } = await supabase
        .from('dds_sessions')
        .select('id, title, description, content_text, video_url', { count: 'exact' })
        .eq('sector', sectorId)
        .eq('is_active', true)
        .order('created_at', { ascending: true });

      console.log('Sessions query result:', { data: sessions, error, count });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Transform to match Topic interface
      const transformedTopics: Topic[] = (sessions || []).map((session: any) => ({
        id: session.id,
        title: session.description,
        module: session.title,
        videoUrl: session.video_url,
        content: session.content_text,
      }));

      console.log('Transformed topics:', transformedTopics);

      // Group topics by module (title)
      const moduleMap = new Map<string, Topic[]>();
      transformedTopics.forEach(topic => {
        if (!moduleMap.has(topic.module)) {
          moduleMap.set(topic.module, []);
        }
        moduleMap.get(topic.module)!.push(topic);
      });

      const groupedModules: Module[] = Array.from(moduleMap.entries()).map(([name, topics]) => ({
        name,
        topics,
      }));

      console.log('Grouped modules:', groupedModules);

      setAllTopics(transformedTopics);
      setModules(groupedModules);
      if (transformedTopics.length > 0) {
        setSelectedTopic(transformedTopics[0].id);
        setCurrentTopic(transformedTopics[0]);
      } else {
        console.log('No active content found for sector:', sectorId);
      }
    } catch (error: any) {
      console.error('Error loading training content:', error);
      toast.error('Erro ao carregar conteúdo de treinamento: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTopicChange = (topicId: string) => {
    setSelectedTopic(topicId);
    const topic = allTopics.find(t => t.id === topicId);
    if (topic) {
      setCurrentTopic(topic);
      // Register progress in database
      if (user) {
        const progressKey = `content_progress_${user.id}_${topicId}`;
        const hasViewed = localStorage.getItem(progressKey);

        if (!hasViewed) {
          localStorage.setItem(progressKey, 'true');
          toast.success('Progresso salvo');
        }
      }
    }
  };

  const getSectorName = () => {
    const names: Record<string, string> = {
      portaria1: 'Portaria 1',
      portaria2: 'Portaria 2',
      balanca: 'Balança 1 e 2',
      cftv: 'Central de CFTV',
      vigilancia: 'Vigilância',
      ssma: 'SSMA (Saúde, Segurança e Meio Ambiente)',
    };
    return names[sectorId!] || 'Setor';
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return '';

    // Handle standard watch URLs
    if (url.includes('watch?v=')) {
      const videoId = url.split('watch?v=')[1].split('&')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }

    // Handle short URLs
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }

    // Already an embed URL or other format
    return url;
  };

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate('/training')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar à Escolha de Setor
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-foreground">{getSectorName()}</h1>
            <p className="text-lg text-muted-foreground">
              Selecione um tópico para iniciar o treinamento
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Selecione o Módulo e Tópico</CardTitle>
              {isLoading ? (
                <div className="flex justify-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                </div>
              ) : (
                <Select value={selectedTopic} onValueChange={handleTopicChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha um tópico" />
                  </SelectTrigger>
                  <SelectContent>
                    {modules.map((module) => (
                      <SelectGroup key={module.name}>
                        <SelectLabel>{module.name}</SelectLabel>
                        {module.topics.map((topic) => (
                          <SelectItem key={topic.id} value={topic.id}>
                            {topic.title}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </CardHeader>
          </Card>

          {currentTopic && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>{currentTopic.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="aspect-video w-full bg-muted rounded-lg overflow-hidden">
                    {currentTopic.videoUrl ? (
                      <iframe
                        width="100%"
                        height="100%"
                        src={getEmbedUrl(currentTopic.videoUrl)}
                        title={currentTopic.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        Nenhum vídeo disponível
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Conteúdo do Treinamento</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose max-w-none">
                    <p className="text-foreground leading-relaxed">{currentTopic.content}</p>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default TrainingContent;