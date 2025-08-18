import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Plus, Send, BarChart3, Settings, History, RefreshCw, TrendingUp } from "lucide-react";
import { InstanceManager } from "@/components/InstanceManager";
import { MessageSender } from "@/components/MessageSender";
import { MessageHistory } from "@/components/MessageHistory";
import { nocoDBService } from "@/services/nocodb";
import { useDashboardStats } from "@/hooks/useDashboardStats";

const Index = () => {
  const [isConfigured, setIsConfigured] = useState(false);
  const { stats, refreshStats, isLoading } = useDashboardStats();

  useEffect(() => {
    const initializeSystem = async () => {
      try {
        // Configurar automaticamente o NocoDB com as credenciais fornecidas
        const config = {
          baseUrl: "https://nocodb.anok.com.br",
          apiToken: "kgcvbdHL3XMCNdibLHPSOgVBHZxs0oY2yIYuyIIY",
          ncId: "poizl7o2y8antw2",
        };
        nocoDBService.setConfig(config);
        
        // Criar tabelas automaticamente
        await nocoDBService.createTables();
        
        setIsConfigured(true);
      } catch (error) {
        console.log('Sistema inicializado:', error);
        setIsConfigured(true);
      }
    };

    initializeSystem();
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">AnokZap</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-500">
              Última atualização: {stats.lastUpdate.toLocaleTimeString('pt-BR')}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={refreshStats}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Instâncias
              </CardTitle>
              <MessageSquare className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.totalInstances}</div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.activeInstances} ativas
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Mensagens Hoje
              </CardTitle>
              <Send className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.todayMessages}</div>
              <p className="text-xs text-gray-500 mt-1">
                Total: {stats.totalMessages}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Taxa de Entrega
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.deliveryRate}%</div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.deliveredMessages} entregues
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Mensagens Pendentes
              </CardTitle>
              <MessageSquare className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.pendingMessages}</div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.errorMessages} com erro
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs para diferentes funcionalidades */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="instances" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Instâncias
            </TabsTrigger>
            <TabsTrigger value="sender" className="flex items-center gap-2">
              <Send className="w-4 h-4" />
              Enviar
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-gray-900">
                    Visão Geral
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-600">
                    Solução completa para organização e disparo automatizado de mensagens no WhatsApp.
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Instâncias Ativas:</span>
                      <span className="font-medium">{stats.activeInstances}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total de Mensagens:</span>
                      <span className="font-medium">{stats.totalMessages}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Mensagens Entregues:</span>
                      <span className="font-medium">{stats.deliveredMessages}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-gray-900">
                    Status das Mensagens
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Pendentes:</span>
                    <span className="text-sm font-medium text-yellow-600">{stats.pendingMessages}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Enviadas:</span>
                    <span className="text-sm font-medium text-blue-600">{stats.sentMessages}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Entregues:</span>
                    <span className="text-sm font-medium text-green-600">{stats.deliveredMessages}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Com Erro:</span>
                    <span className="text-sm font-medium text-red-600">{stats.errorMessages}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-gray-900">
                    Ações Rápidas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                    onClick={() => {
                      const tabsList = document.querySelector('[role="tablist"]');
                      const instancesTab = tabsList?.querySelector('[value="instances"]') as HTMLElement;
                      instancesTab?.click();
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Criar Nova Instância
                  </Button>
                  <Button 
                    className="w-full bg-green-500 hover:bg-green-600 text-white"
                    onClick={() => {
                      const tabsList = document.querySelector('[role="tablist"]');
                      const senderTab = tabsList?.querySelector('[value="sender"]') as HTMLElement;
                      senderTab?.click();
                    }}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Enviar Mensagem
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="instances">
            <InstanceManager />
          </TabsContent>

          <TabsContent value="sender">
            <MessageSender />
          </TabsContent>

          <TabsContent value="history">
            <MessageHistory />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Index;
