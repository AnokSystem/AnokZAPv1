import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Trash2, Smartphone, Phone, QrCode, CheckCircle } from "lucide-react";
import { useInstances } from "@/hooks/useInstances";
import { Instance, nocoDBService } from "@/services/nocodb";
import { QRCodeModal } from "./QRCodeModal";

export const InstanceManager = () => {
  const { instances, isLoading, createInstance, deleteInstance, refreshInstances } = useInstances();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [qrModalInstance, setQrModalInstance] = useState<string>('');
  const [instancesStatus, setInstancesStatus] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<Omit<Instance, 'id' | 'createdAt'>>({
    instanceName: '',
    whatsappNumber: '',
    callbackNumber: '',
    status: 'active'
  });

  // Verificar status das instâncias
  const checkInstancesStatus = async () => {
    const statusMap: Record<string, string> = {};
    
    for (const instance of instances) {
      try {
        const info = await nocoDBService.getInstanceInfo(instance.instanceName);
        
        // A API retorna um array de instâncias
        let status = '';
        if (Array.isArray(info) && info.length > 0) {
          // Buscar pela instância com o nome correto (case insensitive)
          const instanceInfo = info.find(inst => 
            inst.name?.toLowerCase() === instance.instanceName.toLowerCase()
          );
          status = instanceInfo?.connectionStatus;
        } else if (info?.instance) {
          status = info.instance.connectionStatus;
        } else if (info?.connectionStatus) {
          status = info.connectionStatus;
        }
        
        statusMap[instance.instanceName] = status || 'disconnected';
      } catch (error) {
        console.error(`Erro ao verificar status da instância ${instance.instanceName}:`, error);
        statusMap[instance.instanceName] = 'disconnected';
      }
    }
    
    setInstancesStatus(statusMap);
  };

  useEffect(() => {
    if (instances.length > 0) {
      checkInstancesStatus();
      // Verificar status a cada 30 segundos
      const interval = setInterval(checkInstancesStatus, 30000);
      return () => clearInterval(interval);
    }
  }, [instances]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createInstance(formData);
    setFormData({
      instanceName: '',
      whatsappNumber: '',
      callbackNumber: '',
      status: 'active'
    });
    setIsCreateDialogOpen(false);
  };

  const handleDelete = async (id: string, instanceName: string) => {
    await deleteInstance(id, instanceName);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Gerenciar Instâncias
          </CardTitle>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600">
                <Plus className="w-4 h-4 mr-2" />
                Nova Instância
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Nova Instância</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="instanceName">Nome da Instância</Label>
                  <Input
                    id="instanceName"
                    value={formData.instanceName}
                    onChange={(e) => setFormData({ ...formData, instanceName: e.target.value })}
                    placeholder="Ex: empresa-bot"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="whatsappNumber">Número WhatsApp (opcional)</Label>
                  <Input
                    id="whatsappNumber"
                    value={formData.whatsappNumber}
                    onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                    placeholder="5511999999999"
                  />
                </div>
                <div>
                  <Label htmlFor="callbackNumber">Número Callback (opcional)</Label>
                  <Input
                    id="callbackNumber"
                    value={formData.callbackNumber}
                    onChange={(e) => setFormData({ ...formData, callbackNumber: e.target.value })}
                    placeholder="5511888888888"
                  />
                </div>
                <Button type="submit" disabled={isLoading} className="w-full bg-orange-500 hover:bg-orange-600">
                  {isLoading ? 'Criando...' : 'Criar Instância'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {instances.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Smartphone className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nenhuma instância encontrada</p>
            <p className="text-sm">Crie sua primeira instância para começar</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>WhatsApp</TableHead>
                <TableHead>Callback</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {instances.map((instance) => (
                <TableRow key={instance.id}>
                  <TableCell className="font-medium">{instance.instanceName}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      {instance.whatsappNumber}
                    </div>
                  </TableCell>
                  <TableCell>{instance.callbackNumber}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant={instance.status === 'active' ? 'default' : 'secondary'}>
                        {instance.status === 'active' ? 'Ativo' : 'Inativo'}
                      </Badge>
                      {instancesStatus[instance.instanceName] === 'open' && (
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Conectado
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {instance.createdAt ? new Date(instance.createdAt).toLocaleDateString('pt-BR') : '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {instancesStatus[instance.instanceName] === 'open' ? (
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Conectado
                        </Badge>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setQrModalInstance(instance.instanceName)}
                          className="text-green-600 border-green-600 hover:bg-green-50"
                        >
                          <QrCode className="w-4 h-4 mr-1" />
                          Conectar
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir a instância "{instance.instanceName}"? 
                              Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(instance.id!, instance.instanceName)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      
      <QRCodeModal 
        instanceName={qrModalInstance}
        isOpen={qrModalInstance !== ''}
        onOpenChange={(open) => !open && setQrModalInstance('')}
        onConnectionSuccess={() => {
          refreshInstances();
          checkInstancesStatus();
        }}
      />
    </Card>
  );
};