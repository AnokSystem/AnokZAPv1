import { useState, useEffect, useCallback } from "react";
import { nocoDBService, Instance } from "@/services/nocodb";
import { useToast } from "@/hooks/use-toast";
import { triggerDashboardUpdate } from "@/hooks/useDashboardStats";

let loadingInstances = false; // Flag global para evitar múltiplas chamadas

export const useInstances = () => {
  const [instances, setInstances] = useState<Instance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadInstances = useCallback(async () => {
    if (!nocoDBService.isConfigured() || loadingInstances) return;
    
    try {
      loadingInstances = true;
      setIsLoading(true);
      const data = await nocoDBService.getInstances();
      setInstances(data);
    } catch (error) {
      console.error("Erro ao carregar instâncias:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar instâncias",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      loadingInstances = false;
    }
  }, [toast]);

  const createInstance = useCallback(async (instanceData: Omit<Instance, 'id' | 'createdAt'>) => {
    setIsLoading(true);
    try {
      // Criar instância na Evolution API
      await nocoDBService.createEvolutionInstance(instanceData.instanceName, instanceData.callbackNumber);
      
      // Salvar no banco de dados
      await nocoDBService.createInstance(instanceData);
      
      toast({
        title: "Sucesso",
        description: "Instância criada com sucesso",
      });
      
      // Aguardar um pouco antes de recarregar
      setTimeout(() => {
        loadInstances();
      }, 1000);
      
      // Disparar evento para atualizar dashboard
      triggerDashboardUpdate();
    } catch (error) {
      console.error("Erro ao criar instância:", error);
      toast({
        title: "Erro",
        description: "Erro ao criar instância",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [loadInstances, toast]);

  const deleteInstance = useCallback(async (id: string, instanceName?: string) => {
    setIsLoading(true);
    try {
      // Se temos o nome da instância, deletar também da Evolution API
      if (instanceName) {
        try {
          await nocoDBService.deleteEvolutionInstance(instanceName);
        } catch (error) {
          console.warn("Erro ao deletar da Evolution API (pode não existir):", error);
        }
      }
      
      // Deletar do banco de dados
      await nocoDBService.deleteInstance(id);
      toast({
        title: "Sucesso",
        description: "Instância removida com sucesso",
      });
      
      // Aguardar um pouco antes de recarregar
      setTimeout(() => {
        loadInstances();
      }, 1000);
      
      // Disparar evento para atualizar dashboard
      triggerDashboardUpdate();
    } catch (error) {
      console.error("Erro ao remover instância:", error);
      toast({
        title: "Erro",
        description: "Erro ao remover instância",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [loadInstances, toast]);

  useEffect(() => {
    loadInstances();
  }, [loadInstances]);

  return {
    instances,
    isLoading,
    createInstance,
    deleteInstance,
    refreshInstances: loadInstances,
  };
};