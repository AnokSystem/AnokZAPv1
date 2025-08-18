import { useState, useEffect, useMemo, useCallback } from "react";
import { useInstances } from "@/hooks/useInstances";
import { useMessages } from "@/hooks/useMessages";

export interface DashboardStats {
  totalInstances: number;
  activeInstances: number;
  totalMessages: number;
  todayMessages: number;
  deliveredMessages: number;
  pendingMessages: number;
  sentMessages: number;
  errorMessages: number;
  deliveryRate: number;
  lastUpdate: Date;
}

// Evento customizado para atualização do dashboard
export const dashboardUpdateEvent = new CustomEvent('dashboardUpdate');
export const triggerDashboardUpdate = () => {
  window.dispatchEvent(dashboardUpdateEvent);
};

export const useDashboardStats = () => {
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const { instances, refreshInstances } = useInstances();
  const { messages, refreshMessages, isLoading: messagesLoading } = useMessages();

  // Calcular estatísticas usando useMemo para otimização
  const stats: DashboardStats = useMemo(() => {
    const today = new Date().toDateString();
    
    const todayMessages = messages.filter(m => {
      const messageDate = new Date(m.createdAt || '').toDateString();
      return messageDate === today;
    }).length;

    // Normalizar status para considerar diferentes formatos (PT/EN, maiúscula/minúscula)
    const normalizeStatus = (status: string) => status?.toLowerCase();
    
    const deliveredMessages = messages.filter(m => {
      const status = normalizeStatus(m.status);
      return status === 'delivered' || status === 'entregue' || status === 'lido';
    }).length;
    
    const pendingMessages = messages.filter(m => {
      const status = normalizeStatus(m.status);
      return status === 'pending';
    }).length;
    
    const sentMessages = messages.filter(m => {
      const status = normalizeStatus(m.status);
      return status === 'sent' || status === 'enviado';
    }).length;
    
    const errorMessages = messages.filter(m => {
      const status = normalizeStatus(m.status);
      return status === 'error' || status === 'erro';
    }).length;
    
    const deliveryRate = messages.length > 0 ? Math.round((deliveredMessages / messages.length) * 100) : 0;

    return {
      totalInstances: instances.length,
      activeInstances: instances.filter(i => i.status === 'active').length,
      totalMessages: messages.length,
      todayMessages,
      deliveredMessages,
      pendingMessages,
      sentMessages,
      errorMessages,
      deliveryRate,
      lastUpdate,
    };
  }, [instances, messages, lastUpdate]);

  // Função para refresh manual com useCallback para evitar re-criação
  const refreshStats = useCallback(async () => {
    await Promise.all([
      refreshInstances(),
      refreshMessages()
    ]);
    setLastUpdate(new Date());
  }, [refreshInstances, refreshMessages]);

  // Consolidar todos os eventos de atualização em um só useEffect
  useEffect(() => {
    // Atualização inicial
    refreshStats();

    // Event listener para eventos customizados
    const handleDashboardUpdate = () => {
      refreshStats();
    };

    // Event listeners para foco e visibilidade
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refreshStats();
      }
    };

    const handleFocus = () => {
      refreshStats();
    };

    // Adicionar event listeners
    window.addEventListener('dashboardUpdate', handleDashboardUpdate);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    // Interval para atualização automática
    const interval = setInterval(refreshStats, 30000);

    // Cleanup
    return () => {
      window.removeEventListener('dashboardUpdate', handleDashboardUpdate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [refreshStats]);

  // Atualizar timestamp quando dados mudam
  useEffect(() => {
    setLastUpdate(new Date());
  }, [instances.length, messages.length]);

  return {
    stats,
    refreshStats,
    isLoading: messagesLoading,
  };
};