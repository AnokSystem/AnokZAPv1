import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Send, Image, MessageSquare, Users, Upload, Plus, Trash2 } from "lucide-react";
import { useInstances } from "@/hooks/useInstances";
import { useMessages } from "@/hooks/useMessages";
import { useBulkMessage, MessageItem } from "@/hooks/useBulkMessage";

export const MessageSender = () => {
  const { instances } = useInstances();
  const { sendMessage, isLoading: singleLoading, refreshMessages } = useMessages();
  const { sendBulkMessage, parseContactList, isLoading: bulkLoading } = useBulkMessage();
  const [selectedInstance, setSelectedInstance] = useState('');
  const [messageType, setMessageType] = useState<'text' | 'image'>('text');
  const [sendMode, setSendMode] = useState<'single' | 'bulk'>('single');
  const [formData, setFormData] = useState({
    to: '',
    content: '',
    caption: '',
    file: null as File | null,
    contactList: '',
    contactFile: null as File | null
  });
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: '1',
      type: 'text',
      content: '',
      delaySeconds: 0
    }
  ]);

  const isLoading = singleLoading || bulkLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstance) return;

    if (sendMode === 'single') {
      if (!formData.to) return;

      const messageData = {
        instance: selectedInstance,
        to: formData.to,
        type: messageType,
        content: messageType === 'text' ? formData.content : formData.caption || '',
        caption: formData.caption,
        file: formData.file || undefined
      };

      await sendMessage(messageData);
      } else {
        // Envio em massa
        let contacts: string[] = [];
        
        if (formData.contactFile) {
          // Processar arquivo de contatos
          const text = await readFileAsText(formData.contactFile);
          contacts = parseContactList(text);
        } else if (formData.contactList) {
          // Processar lista de contatos do textarea
          contacts = parseContactList(formData.contactList);
        }

        if (contacts.length === 0) {
          return;
        }

        // Validar se todas as mensagens estão preenchidas
        const validMessages = messages.filter(msg => {
          if (msg.type === 'text' && msg.content.trim()) return true;
          if (msg.type === 'image' && msg.file) return true;
          return false;
        });

        if (validMessages.length === 0) {
          return;
        }

        const bulkMessageData = {
          instance: selectedInstance,
          contacts,
          messages: validMessages
        };

        await sendBulkMessage(bulkMessageData);
        
        // Atualizar histórico após envio em massa
        await refreshMessages();
      }

      // Reset form
      setFormData({
        to: '',
        content: '',
        caption: '',
        file: null,
        contactList: '',
        contactFile: null
      });
      setMessages([{
        id: '1',
        type: 'text',
        content: '',
        delaySeconds: 0
      }]);
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] });
    }
  };

  const handleContactFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, contactFile: e.target.files[0] });
    }
  };

  const addMessage = () => {
    if (messages.length < 5) {
      setMessages([...messages, {
        id: Date.now().toString(),
        type: 'text',
        content: '',
        delaySeconds: 5
      }]);
    }
  };

  const removeMessage = (id: string) => {
    if (messages.length > 1) {
      setMessages(messages.filter(msg => msg.id !== id));
    }
  };

  const updateMessage = (id: string, updates: Partial<MessageItem>) => {
    setMessages(messages.map(msg => 
      msg.id === id ? { ...msg, ...updates } : msg
    ));
  };

  const handleMessageFileChange = (id: string, file: File | null) => {
    updateMessage(id, { file });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="w-5 h-5" />
          Enviar Mensagem
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="instance">Instância</Label>
            <Select value={selectedInstance} onValueChange={setSelectedInstance}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma instância" />
              </SelectTrigger>
              <SelectContent>
                {instances.map((instance) => (
                  <SelectItem key={instance.id} value={instance.instanceName}>
                    {instance.instanceName} ({instance.whatsappNumber})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Modo de Envio</Label>
            <Tabs value={sendMode} onValueChange={(value) => setSendMode(value as 'single' | 'bulk')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="single" className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Individual
                </TabsTrigger>
                <TabsTrigger value="bulk" className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Em Massa
                </TabsTrigger>
              </TabsList>

              <TabsContent value="single" className="space-y-4">
                <div>
                  <Label htmlFor="to">Número de Destino</Label>
                  <Input
                    id="to"
                    value={formData.to}
                    onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                    placeholder="5511999999999"
                    required
                  />
                </div>
              </TabsContent>

              <TabsContent value="bulk" className="space-y-4">
                <div>
                  <Label htmlFor="contactList">Lista de Contatos</Label>
                  <Textarea
                    id="contactList"
                    value={formData.contactList}
                    onChange={(e) => setFormData({ ...formData, contactList: e.target.value })}
                    placeholder="Digite os números separados por linha, vírgula ou ponto e vírgula:&#10;5511999999999&#10;5511888888888&#10;..."
                    rows={6}
                    className="mb-2"
                  />
                  <div className="text-sm text-muted-foreground mb-4">
                    Ou faça upload de um arquivo de texto:
                  </div>
                  <div className="flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    <Input
                      type="file"
                      accept=".txt,.csv"
                      onChange={handleContactFileChange}
                      className="flex-1"
                    />
                  </div>
                  {formData.contactFile && (
                    <div className="text-sm text-green-600">
                      Arquivo selecionado: {formData.contactFile.name}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {sendMode === 'bulk' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-semibold">Mensagens ({messages.length}/5)</Label>
              </div>

              {messages.map((message, index) => (
                <Card key={message.id} className="border-2 border-dashed border-muted-foreground/20 bg-muted/5">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </div>
                        <Label className="text-base font-semibold">Mensagem {index + 1}</Label>
                      </div>
                      {messages.length > 1 && (
                        <Button
                          type="button"
                          onClick={() => removeMessage(message.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium">Tipo de Mensagem</Label>
                      <Select 
                        value={message.type} 
                        onValueChange={(value) => updateMessage(message.id, { type: value as 'text' | 'image' })}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">
                            <div className="flex items-center gap-2">
                              <MessageSquare className="w-4 h-4" />
                              Texto
                            </div>
                          </SelectItem>
                          <SelectItem value="image">
                            <div className="flex items-center gap-2">
                              <Image className="w-4 h-4" />
                              Imagem
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {message.type === 'text' ? (
                      <div>
                        <Label className="text-sm font-medium">Conteúdo da Mensagem</Label>
                        <Textarea
                          value={message.content}
                          onChange={(e) => updateMessage(message.id, { content: e.target.value })}
                          placeholder="Digite sua mensagem aqui..."
                          rows={4}
                          className="mt-1 resize-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <Label className="text-sm font-medium">Selecionar Imagem</Label>
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleMessageFileChange(message.id, e.target.files?.[0] || null)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Legenda (opcional)</Label>
                          <Textarea
                            value={message.caption || ''}
                            onChange={(e) => updateMessage(message.id, { caption: e.target.value })}
                            placeholder="Digite uma legenda para a imagem..."
                            rows={3}
                            className="mt-1 resize-none"
                          />
                        </div>
                      </div>
                    )}

                    <div className="bg-muted/30 p-3 rounded-lg">
                      <Label className="text-sm font-medium">Delay após esta mensagem</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Input
                          type="number"
                          min="0"
                          max="300"
                          value={message.delaySeconds}
                          onChange={(e) => updateMessage(message.id, { delaySeconds: parseInt(e.target.value) || 0 })}
                          placeholder="0"
                          className="w-20"
                        />
                        <span className="text-sm text-muted-foreground">segundos</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Tempo de espera antes da próxima mensagem (0-300 segundos)
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {sendMode === 'single' && (
            <Tabs value={messageType} onValueChange={(value) => setMessageType(value as 'text' | 'image')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="text" className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Texto
                </TabsTrigger>
                <TabsTrigger value="image" className="flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  Imagem
                </TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-4">
                <div>
                  <Label htmlFor="content">Mensagem</Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Digite sua mensagem aqui..."
                    rows={4}
                    required
                  />
                </div>
              </TabsContent>

              <TabsContent value="image" className="space-y-4">
                <div>
                  <Label htmlFor="file">Selecionar Imagem</Label>
                  <Input
                    id="file"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="caption">Legenda (opcional)</Label>
                  <Textarea
                    id="caption"
                    value={formData.caption}
                    onChange={(e) => setFormData({ ...formData, caption: e.target.value })}
                    placeholder="Digite uma legenda para a imagem..."
                    rows={3}
                  />
                </div>
              </TabsContent>
            </Tabs>
          )}

          {sendMode === 'bulk' && (
            <div className="flex justify-center">
              <Button
                type="button"
                onClick={addMessage}
                disabled={messages.length >= 5}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Adicionar Mensagem
              </Button>
            </div>
          )}

          <Button 
            type="submit" 
            disabled={
              isLoading || 
              !selectedInstance || 
              (sendMode === 'single' && !formData.to) ||
              (sendMode === 'bulk' && !formData.contactList && !formData.contactFile) ||
              (sendMode === 'single' && messageType === 'text' && !formData.content) || 
              (sendMode === 'single' && messageType === 'image' && !formData.file) ||
              (sendMode === 'bulk' && !messages.some(msg => 
                (msg.type === 'text' && msg.content.trim()) || 
                (msg.type === 'image' && msg.file)
              ))
            }
            className="w-full bg-orange-500 hover:bg-orange-600"
          >
            {isLoading ? 'Enviando...' : sendMode === 'single' ? 'Enviar Mensagem' : 'Enviar Mensagens em Massa'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};