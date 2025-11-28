import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Participant {
  id: string;
  fullName: string;
  registration: string;
  document: string;
  company: string;
  sector: string;
  signature: string;
  date: string;
  time: string;
  status: string;
}

const PresenceList = () => {
  const { user } = useAuth();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [formData, setFormData] = useState({
    fullName: '',
    registration: '',
    document: '',
    company: '',
    sector: '',
  });
  const [signature, setSignature] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    loadParticipants();
    const canvas = document.getElementById('signature-pad') as HTMLCanvasElement;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#000';
      }
    }
  }, []);

  const loadParticipants = async () => {
    try {
      // First, try to load from the dedicated attendance table
      let allParticipants: Participant[] = [];

      try {
        const { data: attendanceData, error: attendanceError } = await supabase
          .from('attendance_records')
          .select(`
            id,
            employee_name,
            employee_registration,
            document,
            company,
            sector,
            signature_data,
            attendance_date
          `)
          .order('attendance_date', { ascending: false });

        if (!attendanceError && attendanceData) {
          const attendanceParticipants: Participant[] = attendanceData.map((item: any) => ({
            id: item.id,
            fullName: item.employee_name,
            registration: item.employee_registration,
            document: item.document,
            company: item.company,
            sector: item.sector,
            signature: item.signature_data,
            date: new Date(item.attendance_date).toLocaleDateString('pt-BR'),
            time: new Date(item.attendance_date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            status: 'Presente'
          }));

          allParticipants = [...allParticipants, ...attendanceParticipants];
        }
      } catch (attendanceLoadError) {
        console.log('attendance_records table not available, loading from dds_participations');
      }

      // Then load from the existing dds_participations table
      try {
        const { data: participationData, error: participationError } = await supabase
          .from('dds_participations')
          .select(`
            id,
            employee_name,
            employee_registration,
            sector,
            signature_data,
            completed_at
          `)
          .order('completed_at', { ascending: false });

        if (!participationError && participationData) {
          const participationParticipants: Participant[] = participationData.map((item: any) => ({
            id: item.id,
            fullName: item.employee_name,
            registration: item.employee_registration,
            document: '', // Not stored in this table
            company: 'N/A', // Not stored in this table
            sector: item.sector,
            signature: item.signature_data,
            date: new Date(item.completed_at).toLocaleDateString('pt-BR'),
            time: new Date(item.completed_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            status: 'Presente'
          }));

          allParticipants = [...allParticipants, ...participationParticipants];
        }
      } catch (participationLoadError) {
        console.error('Error loading from dds_participations:', participationLoadError);
      }

      // Sort all participants by date (newest first)
      allParticipants.sort((a, b) => {
        const dateA = new Date(`${a.date} ${a.time}`).getTime();
        const dateB = new Date(`${b.date} ${b.time}`).getTime();
        return dateB - dateA;
      });

      setParticipants(allParticipants);

    } catch (error: any) {
      console.error('Error loading participants:', error);
      toast.error('Erro ao carregar lista de participantes');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [id]: value
    }));
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
    let clientX, clientY;

    if ('touches' in e) {
      // Touch event
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      // Mouse event
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = e.currentTarget as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e, canvas);

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    // Prevent scrolling on touch devices
    if ('touches' in e && e.cancelable) {
      e.preventDefault();
    }

    const canvas = e.currentTarget as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e, canvas);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = document.getElementById('signature-pad') as HTMLCanvasElement;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setSignature('');
      }
    }
  };

  const saveSignature = () => {
    const canvas = document.getElementById('signature-pad') as HTMLCanvasElement;
    if (canvas) {
      const dataUrl = canvas.toDataURL();
      setSignature(dataUrl);
    }
  };

  const registrarPresenca = async () => {
    if (!formData.fullName || !formData.registration || !formData.document ||
      !formData.company || !formData.sector) {
      toast.error('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (!signature) {
      toast.error('Por favor, forneça sua assinatura digital.');
      return;
    }

    try {
      // Try to save to a dedicated attendance table first (if it exists)
      const { data, error } = await (supabase
        .from('attendance_records') as any)
        .insert([{
          employee_name: formData.fullName,
          employee_registration: formData.registration,
          document: formData.document,
          company: formData.company,
          sector: formData.sector,
          signature_data: signature,
          attendance_date: new Date().toISOString(),
        }])
        .select();

      if (!error && data && data.length > 0) {
        // Successfully saved to the attendance_records table
        const newParticipant: Participant = {
          id: (data[0] as any).id,
          fullName: formData.fullName,
          registration: formData.registration,
          document: formData.document,
          company: formData.company,
          sector: formData.sector,
          signature: signature,
          date: new Date((data[0] as any).attendance_date).toLocaleDateString('pt-BR'),
          time: new Date((data[0] as any).attendance_date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          status: 'Presente'
        };

        setParticipants(prev => [newParticipant, ...prev]);
        limparCampos();
        toast.success('Presença registrada com sucesso!');
        return;
      }
    } catch (directError) {
      console.log('attendance_records table not available, using fallback method');
      // Continue to fallback method
    }

    // Fallback: Try using the existing dds_participations table with an existing session
    try {
      // Try to find any existing session as a fallback
      const { data: fallbackSession, error: fallbackError } = await supabase
        .from('dds_sessions')
        .select('id')
        .limit(1)
        .single();

      if (fallbackError) {
        // If no session is found, inform the user that database setup is needed
        toast.error('Tabela de sessões não encontrada. Entre em contato com o administrador para configurar o banco de dados corretamente.');
        return;
      }

      if (fallbackSession) {
        // Try to insert with the found session ID
        const { data, error } = await (supabase
          .from('dds_participations') as any)
          .insert([{
            employee_name: formData.fullName,
            employee_registration: formData.registration,
            sector: formData.sector,
            signature_data: signature,
            completed_at: new Date().toISOString(),
            user_id: user?.id || null,
            dds_session_id: (fallbackSession as any).id,
            score: 0,
            passing_score: 0,
            passed: true,
          }])
          .select();

        if (error) throw error;

        if (data && data.length > 0) {
          const newParticipant: Participant = {
            id: (data[0] as any).id,
            fullName: formData.fullName,
            registration: formData.registration,
            document: formData.document,
            company: formData.company,
            sector: formData.sector,
            signature: signature,
            date: new Date((data[0] as any).completed_at).toLocaleDateString('pt-BR'),
            time: new Date((data[0] as any).completed_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            status: 'Presente'
          };

          setParticipants(prev => [newParticipant, ...prev]);
          limparCampos();
          toast.success('Presença registrada com sucesso!');
          return;
        }
      }
    } catch (fallbackError: any) {
      console.error('Fallback method failed:', fallbackError);
    }

    // If all methods failed, try the general session approach
    try {
      const sessionId = '00000000-0000-0000-0000-000000000001';

      // First try to create the session if it doesn't exist
      try {
        await (supabase
          .from('dds_sessions') as any)
          .upsert([{
            id: sessionId,
            title: 'Registro Geral de Presença',
            description: 'Sessão dedicada para registros gerais de presença',
            questions_to_draw: 0,
            passing_score: 0,
          }]);
      } catch (sessionError) {
        console.log("Session might already exist:", sessionError);
      }

      const { data, error } = await (supabase
        .from('dds_participations') as any)
        .insert([{
          employee_name: formData.fullName,
          employee_registration: formData.registration,
          sector: formData.sector,
          signature_data: signature,
          completed_at: new Date().toISOString(),
          user_id: user?.id || null,
          dds_session_id: sessionId,
          score: 0,
          passing_score: 0,
          passed: true,
        }])
        .select();

      if (error) throw error;

      if (data && data.length > 0) {
        const newParticipant: Participant = {
          id: (data[0] as any).id,
          fullName: formData.fullName,
          registration: formData.registration,
          document: formData.document,
          company: formData.company,
          sector: formData.sector,
          signature: signature,
          date: new Date((data[0] as any).completed_at).toLocaleDateString('pt-BR'),
          time: new Date((data[0] as any).completed_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          status: 'Presente'
        };

        setParticipants(prev => [newParticipant, ...prev]);
        limparCampos();
        toast.success('Presença registrada com sucesso!');
        return;
      }
    } catch (finalError: any) {
      console.error('All methods failed:', finalError);
      toast.error('Erro ao registrar presença. Verifique a conexão com o banco de dados. Detalhes: ' + finalError.message);
    }
  };

  const salvarRegistro = () => {
    if (participants.length === 0) {
      alert('Não há registros para salvar.');
      return;
    }

    try {
      const dataStr = JSON.stringify(participants, null, 2);
      const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;

      const exportFileDefaultName = `presenca-registro-${new Date().toISOString().slice(0, 10)}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();

      alert('Registro salvo com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar registro:', error);
      alert('Erro ao salvar o registro. Verifique o console para mais detalhes.');
    }
  };

  const exportarPDF = () => {
    if (participants.length === 0) {
      alert('Não há registros para exportar.');
      return;
    }

    // Create a new window with the table
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const tableContent = participants.map(p =>
        `<tr>
          <td>${p.fullName}</td>
          <td>${p.registration}</td>
          <td>${p.document}</td>
          <td>${p.company}</td>
          <td>${p.sector}</td>
          <td>${p.date} ${p.time}</td>
          <td>${p.status}</td>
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
    if (participants.length === 0) {
      alert('Não há registros para enviar.');
      return;
    }

    const subject = encodeURIComponent('Lista de Presença - Registro de Participantes');
    const participantList = participants.map(p =>
      'Nome: ' + p.fullName + '\nMatrícula: ' + p.registration + '\nDocumento: ' + p.document +
      '\nEmpresa: ' + p.company + '\nSetor: ' + p.sector + '\nData/Hora: ' + p.date + ' ' + p.time + '\n\n'
    ).join('');
    const body = encodeURIComponent(
      'Lista de Participantes:\n\n' + participantList
    );

    window.location.href = 'mailto:?subject=' + subject + '&body=' + body;
  };

  const limparCampos = () => {
    setFormData({
      fullName: '',
      registration: '',
      document: '',
      company: '',
      sector: '',
    });
    setSignature('');
    clearSignature();
  };

  const handleSelectChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      sector: value
    }));
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-secondary">
        <h3 className="text-xl font-semibold mb-4">📝 Registro de Participantes</h3>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Nome Completo:</Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="registration">Matrícula/RE:</Label>
            <Input
              id="registration"
              value={formData.registration}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="document">Documento (CPF/RG):</Label>
            <Input
              id="document"
              value={formData.document}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="company">Empresa:</Label>
            <Input
              id="company"
              value={formData.company}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sector">Setor de Atuação:</Label>
            <Select value={formData.sector} onValueChange={handleSelectChange}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o setor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Portaria 1">Portaria 1</SelectItem>
                <SelectItem value="Portaria 2">Portaria 2</SelectItem>
                <SelectItem value="Balança 1">Balança 1</SelectItem>
                <SelectItem value="Balança 2">Balança 2</SelectItem>
                <SelectItem value="Central de Monitoramento">Central de Monitoramento</SelectItem>
                <SelectItem value="Vigilância Portaria 1">Vigilância Portaria 1</SelectItem>
                <SelectItem value="Vigilância Portaria 2">Vigilância Portaria 2</SelectItem>
                <SelectItem value="Vigilante Ronda">Vigilante Ronda</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="signature">Assinatura Digital:</Label>
            <div className="border rounded-md p-2 bg-white">
              <canvas
                id="signature-pad"
                width="500"
                height="100"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleMouseDown}
                onTouchMove={handleMouseMove}
                onTouchEnd={handleMouseUp}
                className="border rounded w-full cursor-crosshair"
                style={{ touchAction: 'none' }}
              />
              <div className="flex gap-2 mt-2">
                <Button type="button" onClick={saveSignature} variant="outline" size="sm">
                  Salvar Assinatura
                </Button>
                <Button type="button" onClick={clearSignature} variant="outline" size="sm">
                  Limpar
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <Button type="button" onClick={registrarPresenca} className="bg-green-600 hover:bg-green-700">
              ✅ Registrar Presença
            </Button>
            <Button type="button" onClick={salvarRegistro} className="bg-green-600 hover:bg-green-700">
              💾 Salvar Registro
            </Button>
            <Button type="button" onClick={limparCampos} variant="destructive">
              🗑️ Limpar Campos
            </Button>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        <h3 className="text-xl font-semibold">📋 Lista de Participantes Registrados</h3>
        <div className="overflow-x-auto">
          {participants.length > 0 ? (
            <table className="min-w-full border border-gray-200">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border px-4 py-2 text-left">Nome Completo</th>
                  <th className="border px-4 py-2 text-left">Matrícula/RE</th>
                  <th className="border px-4 py-2 text-left">Documento</th>
                  <th className="border px-4 py-2 text-left">Empresa</th>
                  <th className="border px-4 py-2 text-left">Setor</th>
                  <th className="border px-4 py-2 text-left">Data/Hora</th>
                  <th className="border px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {participants.map(participant => (
                  <tr key={participant.id} className="hover:bg-gray-50">
                    <td className="border px-4 py-2">{participant.fullName}</td>
                    <td className="border px-4 py-2">{participant.registration}</td>
                    <td className="border px-4 py-2">{participant.document}</td>
                    <td className="border px-4 py-2">{participant.company}</td>
                    <td className="border px-4 py-2">{participant.sector}</td>
                    <td className="border px-4 py-2">{participant.date} {participant.time}</td>
                    <td className="border px-4 py-2">
                      <div className="flex flex-col">
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-sm mb-1">
                          {participant.status}
                        </span>
                        {participant.signature && (
                          <img
                            src={participant.signature}
                            alt="Assinatura do participante"
                            className="max-w-[100px] max-h-[50px] border border-gray-300 rounded"
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum participante registrado ainda
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PresenceList;