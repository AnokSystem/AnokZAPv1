import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QrCode, RefreshCw, CheckCircle } from "lucide-react";
import { nocoDBService } from "@/services/nocodb";
import { useToast } from "@/hooks/use-toast";

interface QRCodeModalProps {
  instanceName: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConnectionSuccess?: () => void;
}

export const QRCodeModal = ({ instanceName, isOpen, onOpenChange, onConnectionSuccess }: QRCodeModalProps) => {
  const [qrCode, setQrCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string>('');
  const { toast } = useToast();

  const connectInstance = async () => {
    setIsLoading(true);
    try {
      const result = await nocoDBService.connectInstance(instanceName);
      if (result.base64) {
        setQrCode(result.base64);
        setConnectionStatus('disconnected');
        // Verificar status da conexão periodicamente
        checkConnectionStatus();
      }
    } catch (error) {
      console.error('Erro ao conectar instância:', error);
      toast({
        title: "Erro",
        description: "Erro ao gerar QR Code",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const checkConnectionStatus = async () => {
    try {
      const info = await nocoDBService.getInstanceInfo(instanceName);
      console.log('Status da instância:', info);
      
      // A API retorna um array de instâncias
      let status = '';
      if (Array.isArray(info) && info.length > 0) {
        // Buscar pela instância com o nome correto (case insensitive)
        const instance = info.find(inst => 
          inst.name?.toLowerCase() === instanceName.toLowerCase()
        );
        status = instance?.connectionStatus;
      } else if (info?.instance) {
        status = info.instance.connectionStatus;
      } else if (info?.connectionStatus) {
        status = info.connectionStatus;
      }
      
      console.log('Status detectado:', status);
      
      if (status === 'open' || status === 'connected') {
        setConnectionStatus('connected');
        setQrCode(''); // Limpar QR Code quando conectado
        toast({
          title: "Sucesso",
          description: "Instância conectada com sucesso!",
        });
        
        // Fechar modal e atualizar página após 2 segundos
        setTimeout(() => {
          onConnectionSuccess?.();
          onOpenChange(false);
        }, 2000);
      } else if (connectionStatus !== 'connected') {
        // Verificar novamente em 3 segundos se não estiver conectado
        setTimeout(checkConnectionStatus, 3000);
      }
    } catch (error) {
      console.error('Erro ao verificar status:', error);
      // Se der erro, tentar novamente em 5 segundos
      if (connectionStatus !== 'connected') {
        setTimeout(checkConnectionStatus, 5000);
      }
    }
  };

  useEffect(() => {
    if (isOpen && instanceName) {
      connectInstance();
    }
  }, [isOpen, instanceName]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5" />
            Conectar Instância: {instanceName}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {connectionStatus === 'connected' ? (
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
              <p className="text-green-700 font-medium">Instância conectada com sucesso!</p>
              <p className="text-sm text-gray-600">Agora você pode enviar mensagens através desta instância.</p>
            </div>
          ) : qrCode ? (
            <div className="text-center space-y-4">
              <p className="text-sm text-gray-600">
                Escaneie este QR Code com o WhatsApp para conectar a instância:
              </p>
              <div className="flex justify-center">
                <img 
                  src={qrCode} 
                  alt="QR Code WhatsApp" 
                  className="max-w-64 max-h-64 border rounded-lg"
                />
              </div>
              <p className="text-xs text-gray-500">
                Aguardando conexão... O status será atualizado automaticamente.
              </p>
            </div>
          ) : (
            <div className="text-center py-8">
              {isLoading ? (
                <div className="space-y-4">
                  <RefreshCw className="w-8 h-8 mx-auto animate-spin text-orange-500" />
                  <p>Gerando QR Code...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <QrCode className="w-16 h-16 mx-auto text-gray-400" />
                  <p className="text-gray-600">Clique para gerar o QR Code</p>
                  <Button 
                    onClick={connectInstance}
                    className="bg-orange-500 hover:bg-orange-600"
                  >
                    Gerar QR Code
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};