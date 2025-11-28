import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Video } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface Content {
  id: string;
  sector: string;
  module: string;
  topic: string;
  videoUrl: string;
  text: string;
  is_active: boolean;
  questions_to_draw: number;
  passing_score: number;
}

const sectors = ['portaria1', 'portaria2', 'balanca', 'cftv', 'vigilancia', 'ssma'];

const sectorNames: Record<string, string> = {
  portaria1: 'Portaria 1',
  portaria2: 'Portaria 2',
  balanca: 'Balança 1 e 2',
  cftv: 'Central de CFTV',
  vigilancia: 'Vigilância',
  ssma: 'SSMA (Saúde, Segurança e Meio Ambiente)',
};

const ContentManagement = () => {
  const [contents, setContents] = useState<Content[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    sector: '',
    title: '',
    description: '',
    videoUrl: '',
    text: '',
    questions_to_draw: 5,
    passing_score: 80,
  });

  // Load content from database on component mount
  useEffect(() => {
    loadContents();
  }, []);

  const loadContents = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('dds_sessions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform the data to match our interface
      const transformedContents = (data || []).map(item => ({
        id: item.id,
        sector: item.sector || '',
        module: item.title || '',
        topic: item.description || '',
        videoUrl: item.video_url || '',
        text: item.content_text || '',
        is_active: item.is_active || false,
        questions_to_draw: item.questions_to_draw || 5,
        passing_score: item.passing_score || 80,
      }));

      setContents(transformedContents);
    } catch (error: any) {
      console.error('Error loading content:', error);
      toast.error('Erro ao carregar conteúdo: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingContent) {
        const { error } = await supabase
          .from('dds_sessions')
          .update({
            title: formData.title,
            description: formData.description,
            content_text: formData.text,
            video_url: formData.videoUrl,
            sector: formData.sector,
            questions_to_draw: formData.questions_to_draw,
            passing_score: formData.passing_score,
          })
          .eq('id', editingContent.id);

        if (error) throw error;
        toast.success('Conteúdo atualizado com sucesso!');
      } else {
        const { error } = await supabase
          .from('dds_sessions')
          .insert([{
            title: formData.title,
            description: formData.description,
            content_text: formData.text,
            video_url: formData.videoUrl,
            sector: formData.sector,
            questions_to_draw: formData.questions_to_draw,
            passing_score: formData.passing_score,
            is_active: false, // Content starts as inactive
          }]);

        if (error) throw error;
        toast.success('Conteúdo adicionado com sucesso!');
      }

      // Reload content
      await loadContents();
      setIsDialogOpen(false);
      setFormData({ 
        sector: '', 
        title: '', 
        description: '', 
        videoUrl: '', 
        text: '', 
        questions_to_draw: 5,
        passing_score: 80
      });
      setEditingContent(null);
    } catch (error: any) {
      console.error('Error saving content:', error);
      toast.error('Erro ao salvar conteúdo: ' + error.message);
    }
  };

  const handleEdit = (content: Content) => {
    setEditingContent(content);
    setFormData({
      sector: content.sector,
      title: content.module,
      description: content.topic,
      videoUrl: content.videoUrl,
      text: content.text,
      questions_to_draw: content.questions_to_draw || 5,
      passing_score: content.passing_score || 80,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este conteúdo?')) return;

    try {
      const { error } = await supabase
        .from('dds_sessions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      await loadContents();
      toast.success('Conteúdo removido com sucesso!');
    } catch (error: any) {
      console.error('Error deleting content:', error);
      toast.error('Erro ao remover conteúdo: ' + error.message);
    }
  };

  const toggleActivation = async (id: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from('dds_sessions')
        .update({ is_active: !currentState })
        .eq('id', id);

      if (error) throw error;
      
      await loadContents();
      toast.success(`Conteúdo ${!currentState ? 'ativado' : 'desativado'} com sucesso!`);
    } catch (error: any) {
      console.error('Error toggling activation:', error);
      toast.error('Erro ao atualizar status do conteúdo: ' + error.message);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Gerenciamento de Conteúdo</CardTitle>
              <CardDescription>Adicione e gerencie vídeos e textos de treinamento</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { 
                  setEditingContent(null); 
                  setFormData({ 
                    sector: '', 
                    title: '', 
                    description: '', 
                    videoUrl: '', 
                    text: '', 
                    questions_to_draw: 5,
                    passing_score: 80
                  }); 
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Conteúdo
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingContent ? 'Editar Conteúdo' : 'Novo Conteúdo'}</DialogTitle>
                  <DialogDescription>
                    {editingContent ? 'Atualize o conteúdo de treinamento' : 'Adicione um novo conteúdo de treinamento'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="sector">Setor</Label>
                    <Select value={formData.sector} onValueChange={(value) => setFormData({ ...formData, sector: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o setor" />
                      </SelectTrigger>
                      <SelectContent>
                        {sectors.map((sector) => (
                          <SelectItem key={sector} value={sector}>
                            {sectorNames[sector]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="title">Título</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Ex: Módulo 1 - Fundamentos de Segurança do Trabalho"
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Título do conteúdo de treinamento
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Input
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Ex: Política de SSMA"
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Descrição resumida do conteúdo
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="videoUrl">URL do Vídeo</Label>
                    <Input
                      id="videoUrl"
                      value={formData.videoUrl}
                      onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                    <p className="text-xs text-muted-foreground">
                      Insira URLs do YouTube ou Vimeo. Ex: https://www.youtube.com/watch?v=XXX
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="text">Conteúdo Textual</Label>
                    <Textarea
                      id="text"
                      value={formData.text}
                      onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                      placeholder="Descreva os procedimentos e informações importantes..."
                      rows={4}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="questions_to_draw">Quantidade de Questões</Label>
                      <Input
                        id="questions_to_draw"
                        type="number"
                        value={formData.questions_to_draw}
                        onChange={(e) => setFormData({ ...formData, questions_to_draw: parseInt(e.target.value) || 5 })}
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
                        value={formData.passing_score}
                        onChange={(e) => setFormData({ ...formData, passing_score: parseInt(e.target.value) || 80 })}
                        min="1"
                        max="100"
                      />
                      <p className="text-xs text-muted-foreground">
                        Percentual necessário para aprovação
                      </p>
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    {editingContent ? 'Atualizar' : 'Adicionar'}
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
              <p className="mt-2 text-muted-foreground">Carregando conteúdo...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {contents.map((content) => (
                <Card key={content.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <CardDescription className="text-xs">{sectorNames[content.sector]}</CardDescription>
                          <div className={`w-3 h-3 rounded-full ${content.is_active ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                        </div>
                        <CardTitle className="text-base mt-1">{content.module}</CardTitle>
                        <CardDescription className="text-sm mt-1 font-medium">{content.topic}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {content.videoUrl && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Video className="w-4 h-4" />
                        <span className="truncate">Vídeo disponível</span>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground line-clamp-2">{content.text}</p>
                    <div className="flex gap-2 pt-2">
                      <Button 
                        variant={content.is_active ? "default" : "outline"} 
                        size="sm" 
                        onClick={() => toggleActivation(content.id, content.is_active)}
                        className="flex-1"
                      >
                        {content.is_active ? 'Ativado' : 'Desativado'}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleEdit(content)}>
                        <Pencil className="w-3 h-3 mr-1" />
                        Editar
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(content.id)}>
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentManagement;
