import { useState, useEffect, useCallback } from "react";
import { nocoDBService, Message } from "@/services/nocodb";
import { useToast } from "@/hooks/use-toast";

let loadingMessages = false; // Flag global para evitar múltiplas chamadas

export const useMessages = (filters?: { instance?: string; status?: string }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadMessages = useCallback(async () => {
    if (!nocoDBService.isConfigured() || loadingMessages) {
      console.log('NocoDB não configurado ou já carregando');
      return;
    }
    
    try {
      loadingMessages = true;
      setIsLoading(true);
      
      // Convert "all" values to empty strings for the API
      const apiFilters = filters ? {
        instance: filters.instance === 'all-instances' ? '' : filters.instance,
        status: filters.status === 'all-status' ? '' : filters.status
      } : undefined;
      
      const data = await nocoDBService.getMessages(apiFilters);
      setMessages(data);
    } catch (error) {
      console.error("Erro ao carregar mensagens:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar mensagens",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      loadingMessages = false;
    }
  }, [filters, toast]);

  const sendMessage = useCallback(async (messageData: {
    instance: string;
    to: string;
    type: 'text' | 'image';
    content: string;
    caption?: string;
    file?: File;
  }) => {
    setIsLoading(true);
    try {
      // Verificar se a instância está conectada antes de tentar enviar
      const instanceData = await nocoDBService.getInstanceStatus(messageData.instance);
      if (!instanceData || instanceData.connectionStatus !== 'open') {
        throw new Error(`A instância ${messageData.instance} não está conectada ao WhatsApp. Status: ${instanceData?.connectionStatus || 'não encontrada'}`);
      }
      // Salvar mensagem no banco como pendente e obter o ID
      const createdMessage = await nocoDBService.createMessage({
        instance: messageData.instance,
        to: messageData.to,
        type: messageData.type,
        content: messageData.content,
        caption: messageData.caption,
        status: 'pending',
      });
      // Buscar dados completos da instância para obter o callback
      const instances = await nocoDBService.getInstances();
      const selectedInstance = instances.find(inst => inst.instanceName === messageData.instance);
      
      if (!selectedInstance) {
        throw new Error('Instância não encontrada');
      }

      // Preparar payload para o webhook do n8n (mesmo usado no envio em massa)
      let messagePayload: any = {};
      
      if (messageData.type === 'text') {
        messagePayload = { text: messageData.content };
      } else if (messageData.type === 'image' && messageData.file) {
        const base64File = await nocoDBService.fileToBase64(messageData.file);
        messagePayload = {
          caption: messageData.caption || '',
          file: base64File,
        };
      }

      const payload = {
        instance: messageData.instance,
        instanceName: selectedInstance.instanceName,
        callbackNumber: selectedInstance.callbackNumber,
        contacts: [messageData.to],
        messages: [{
          type: messageData.type,
          message: messagePayload,
          delaySeconds: 0,
          messageId: createdMessage.id, // ID da mensagem criada no banco
        }],
      };

      // Enviar para o mesmo webhook usado no envio em massa
      const response = await fetch('https://webhook.anok.com.br/webhook/disparo-zap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Erro ao enviar mensagem: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Mensagem enviada com sucesso:', result);

      toast({
        title: "Sucesso",
        description: "Mensagem enviada com sucesso",
      });

      // Aguardar um pouco antes de recarregar
      setTimeout(() => {
        loadMessages();
      }, 1000);
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      toast({
        title: "Erro",
        description: "Erro ao enviar mensagem",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [loadMessages, toast]);

  const updateMessageStatus = useCallback(async (id: string, status: Message['status']) => {
    try {
      await nocoDBService.updateMessage(id, { status });
      
      // Aguardar um pouco antes de recarregar
      setTimeout(() => {
        loadMessages();
      }, 500);
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
    }
  }, [loadMessages]);

  // Carregar mensagens quando os filtros mudarem
  useEffect(() => {
    loadMessages();
  }, [filters?.instance, filters?.status, loadMessages]);

  return {
    messages,
    isLoading,
    sendMessage,
    updateMessageStatus,
    refreshMessages: loadMessages,
  };
};