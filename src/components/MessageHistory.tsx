import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MessageSquare, Image, Clock, CheckCircle, XCircle, Eye, RefreshCw, Send, CheckCheck } from "lucide-react";
import { useMessages } from "@/hooks/useMessages";
import { useInstances } from "@/hooks/useInstances";

export const MessageHistory = () => {
  const [filters, setFilters] = useState({ instance: 'all-instances', status: 'all-status' });
  const [searchTerm, setSearchTerm] = useState('');
  const { messages, isLoading, refreshMessages } = useMessages(filters);
  const { instances } = useInstances();

  const getStatusIcon = (status: string) => {
    console.log('Status recebido:', status); // Debug log
    // Normalizar status para minúsculas para comparação
    const normalizedStatus = status.toLowerCase();
    
    if (normalizedStatus === 'pending' || normalizedStatus === 'pendente') {
      return <Clock className="w-4 h-4 text-amber-500" />;
    }
    if (normalizedStatus === 'sent' || normalizedStatus === 'enviado') {
      return <Send className="w-4 h-4 text-blue-500" />;
    }
    if (normalizedStatus === 'delivered' || normalizedStatus === 'entregue') {
      return <CheckCheck className="w-4 h-4 text-emerald-500" />;
    }
    if (normalizedStatus === 'read' || normalizedStatus === 'lido') {
      return <Eye className="w-4 h-4 text-emerald-600" />;
    }
    if (normalizedStatus === 'error' || normalizedStatus === 'erro') {
      return <XCircle className="w-4 h-4 text-red-500" />;
    }
    // Fallback
    return <Clock className="w-4 h-4 text-muted-foreground" />;
  };

  const getStatusText = (status: string) => {
    const statusMap = {
      pending: 'Pendente',
      sent: 'Enviado',
      delivered: 'Entregue',
      read: 'Lido',
      error: 'Erro'
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'pending':
        return 'outline';
      case 'sent':
        return 'secondary';
      case 'delivered':
        return 'default';
      case 'read':
        return 'default';
      case 'error':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const filteredMessages = messages.filter(message => {
    // Filtro de busca (número ou conteúdo)
    const matchesSearch = searchTerm === '' || 
      message.to.includes(searchTerm) || 
      message.content.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Filtro de instância
    const matchesInstance = filters.instance === 'all-instances' || 
      message.instance === filters.instance;
    
    // Filtro de status - normalizar para comparação
    const normalizedMessageStatus = message.status.toLowerCase();
    const normalizedFilterStatus = filters.status.toLowerCase();
    
    const matchesStatus = filters.status === 'all-status' || 
      normalizedMessageStatus === normalizedFilterStatus ||
      // Considerar diferentes formatos de status
      (normalizedFilterStatus === 'delivered' && (normalizedMessageStatus === 'entregue' || normalizedMessageStatus === 'delivered')) ||
      (normalizedFilterStatus === 'error' && (normalizedMessageStatus === 'erro' || normalizedMessageStatus === 'error')) ||
      (normalizedFilterStatus === 'read' && (normalizedMessageStatus === 'lido' || normalizedMessageStatus === 'read')) ||
      (normalizedFilterStatus === 'sent' && (normalizedMessageStatus === 'enviado' || normalizedMessageStatus === 'sent'));
    
    return matchesSearch && matchesInstance && matchesStatus;
  });

  // Debug log para verificar os dados das mensagens
  console.log('Mensagens carregadas:', messages.map(m => ({ id: m.id, status: m.status, type: typeof m.status })));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Histórico de Mensagens
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={refreshMessages}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </CardTitle>
        <div className="flex gap-4 mt-4">
          <div className="flex-1">
            <Label htmlFor="search">Buscar</Label>
            <Input
              id="search"
              placeholder="Buscar por número ou conteúdo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="instanceFilter">Instância</Label>
            <Select value={filters.instance} onValueChange={(value) => setFilters({ ...filters, instance: value })}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Todas as instâncias" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-instances">Todas as instâncias</SelectItem>
                {instances.map((instance) => (
                  <SelectItem key={instance.id} value={instance.instanceName}>
                    {instance.instanceName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="statusFilter">Status</Label>
            <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Todos os status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-status">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-gray-500" />
                    Todos os status
                  </div>
                </SelectItem>
                <SelectItem value="pending">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500" />
                    Pendente
                  </div>
                </SelectItem>
                <SelectItem value="sent">
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-blue-500" />
                    Enviado
                  </div>
                </SelectItem>
                <SelectItem value="delivered">
                  <div className="flex items-center gap-2">
                    <CheckCheck className="w-4 h-4 text-emerald-500" />
                    Entregue
                  </div>
                </SelectItem>
                <SelectItem value="read">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-emerald-600" />
                    Lido
                  </div>
                </SelectItem>
                <SelectItem value="error">
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-500" />
                    Erro
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-gray-500">
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
              <span>Carregando mensagens...</span>
            </div>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="font-medium">Nenhuma mensagem encontrada</p>
            <p className="text-sm mt-2">
              {searchTerm || filters.instance !== 'all-instances' || filters.status !== 'all-status' 
                ? 'Tente ajustar os filtros de busca' 
                : 'As mensagens enviadas aparecerão aqui'}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Instância</TableHead>
                <TableHead>Para</TableHead>
                <TableHead>Conteúdo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Enviado em</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMessages.map((message) => (
                <TableRow key={message.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {message.type === 'text' ? (
                        <MessageSquare className="w-4 h-4 text-blue-500" />
                      ) : (
                        <Image className="w-4 h-4 text-green-500" />
                      )}
                      {message.type === 'text' ? 'Texto' : 'Imagem'}
                    </div>
                  </TableCell>
                  <TableCell>{message.instance}</TableCell>
                  <TableCell>{message.to}</TableCell>
                  <TableCell>
                    <div className="max-w-xs truncate">
                      {message.type === 'text' ? message.content : (message.caption || 'Imagem sem legenda')}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(message.status)} className="flex items-center gap-1 w-fit">
                      {getStatusIcon(message.status)}
                      {getStatusText(message.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {message.createdAt ? new Date(message.createdAt).toLocaleString('pt-BR') : '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};