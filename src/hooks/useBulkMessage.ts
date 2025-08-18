import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { nocoDBService } from "@/services/nocodb";
import { triggerDashboardUpdate } from "@/hooks/useDashboardStats";

export interface MessageItem {
  id: string;
  type: 'text' | 'image';
  content: string;
  caption?: string;
  file?: File;
  delaySeconds: number;
}

export interface BulkMessageData {
  instance: string;
  contacts: string[];
  messages: MessageItem[];
}

export const useBulkMessage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const sendBulkMessage = async (messageData: BulkMessageData) => {
    setIsLoading(true);
    try {
      // Verificar se NocoDB está configurado
      if (!nocoDBService.isConfigured()) {
        throw new Error('NocoDB não configurado');
      }

      // Buscar dados completos da instância para obter o callback
      const instances = await nocoDBService.getInstances();
      const selectedInstance = instances.find(inst => inst.instanceName === messageData.instance);
      
      if (!selectedInstance) {
        throw new Error('Instância não encontrada');
      }

      // Registrar todas as mensagens no NocoDB primeiro
      const totalMessages = messageData.contacts.length * messageData.messages.length;
      
      for (const contact of messageData.contacts) {
        for (const message of messageData.messages) {
          await nocoDBService.createMessage({
            instance: messageData.instance,
            to: contact,
            type: message.type,
            content: message.type === 'text' ? message.content : (message.caption || ''),
            caption: message.caption,
            status: 'pending',
          });
        }
      }

      // Preparar as mensagens para envio
      const processedMessages = await Promise.all(
        messageData.messages.map(async (message) => {
          let processedMessage: any = {
            type: message.type,
            delaySeconds: message.delaySeconds,
          };

          if (message.type === 'text') {
            processedMessage.message = { text: message.content };
          } else if (message.type === 'image' && message.file) {
            const base64File = await fileToBase64(message.file);
            processedMessage.message = {
              caption: message.caption || '',
              file: base64File,
            };
          }

          return processedMessage;
        })
      );

      const payload = {
        instance: messageData.instance,
        instanceName: selectedInstance.instanceName,
        callbackNumber: selectedInstance.callbackNumber,
        contacts: messageData.contacts,
        messages: processedMessages,
      };

      // Enviar para o webhook do n8n
      const response = await fetch('https://webhook.anok.com.br/webhook/disparo-zap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Erro ao enviar mensagens: ${response.statusText}`);
      }

      toast({
        title: "Sucesso",
        description: `${totalMessages} mensagem(ns) registrada(s) e enviada(s) para ${messageData.contacts.length} contatos`,
      });

      // Disparar evento para atualizar dashboard
      triggerDashboardUpdate();

      return await response.json();
    } catch (error) {
      console.error("Erro ao enviar mensagens em massa:", error);
      toast({
        title: "Erro",
        description: "Erro ao enviar mensagens em massa",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove o prefixo "data:image/jpeg;base64," para enviar apenas o base64
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const parseContactList = (text: string): string[] => {
    // Remove espaços em branco e quebras de linha, depois filtra números válidos
    return text
      .split(/[\n,;]/)
      .map(contact => contact.trim())
      .filter(contact => contact.length > 0)
      .map(contact => contact.replace(/\D/g, '')) // Remove caracteres não numéricos
      .filter(contact => contact.length >= 10); // Filtra números com pelo menos 10 dígitos
  };

  return {
    sendBulkMessage,
    parseContactList,
    isLoading,
  };
};