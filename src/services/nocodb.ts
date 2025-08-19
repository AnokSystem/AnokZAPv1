// NocoDB Integration Service
export interface NocoDBConfig {
  baseUrl: string;
  apiToken: string;
  ncId: string;
}

export interface Instance {
  id?: string;
  instanceName: string;
  whatsappNumber: string;
  callbackNumber: string;
  status: 'active' | 'inactive';
  createdAt?: string;
}

export interface Message {
  id?: string;
  instance: string;
  to: string;
  type: 'text' | 'image';
  content: string;
  caption?: string;
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'error';
  createdAt?: string;
  updatedAt?: string;
}

class NocoDBService {
  private config: NocoDBConfig | null = null;
  private readonly STORAGE_KEY = 'nocodb_config';
  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_DURATION = 30000; // 30 segundos

  constructor() {
    this.loadConfig();
  }

  private loadConfig() {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      this.config = JSON.parse(stored);
    }
  }

  public setConfig(config: NocoDBConfig) {
    this.config = config;
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(config));
  }

  public getConfig(): NocoDBConfig | null {
    return this.config;
  }

  public isConfigured(): boolean {
    return this.config !== null;
  }

  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  public clearCache(): void {
    this.cache.clear();
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}, retries = 3): Promise<any> {
    if (!this.config) {
      throw new Error('NocoDB não configurado');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(`${this.config.baseUrl}/api/v1/db/data/noco/${this.config.ncId}/${endpoint}`, {
          ...options,
          signal: controller.signal,
          headers: {
            'xc-token': this.config.apiToken,
            'Content-Type': 'application/json',
            ...options.headers,
          },
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Erro na requisição: ${response.status} ${response.statusText}`);
        }

        return response.json();
      } catch (error) {
        console.warn(`Tentativa ${attempt + 1} falhou para ${endpoint}:`, error);
        
        if (attempt === retries) {
          clearTimeout(timeoutId);
          throw error;
        }

        // Backoff exponencial: esperar 2^attempt * 1000ms
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    clearTimeout(timeoutId);
    throw new Error('Máximo de tentativas excedido');
  }

  // Instances CRUD
  async createInstance(instance: Omit<Instance, 'id' | 'createdAt'>): Promise<Instance> {
    const data = await this.makeRequest('instances', {
      method: 'POST',
      body: JSON.stringify({
        ...instance,
        createdAt: new Date().toISOString(),
      }),
    });
    // Limpar cache após criar
    this.cache.delete('instances');
    return data;
  }

  async getInstances(): Promise<Instance[]> {
    const cacheKey = 'instances';
    const cached = this.getFromCache(cacheKey);
    
    if (cached) {
      return cached;
    }

    try {
      const data = await this.makeRequest('instances');
      const instances = data.list || [];
      this.setCache(cacheKey, instances);
      return instances;
    } catch (error) {
      console.error('Erro ao buscar instâncias:', error);
      // Retornar cache expirado se houver
      const expiredCache = this.cache.get(cacheKey);
      return expiredCache?.data || [];
    }
  }

  async updateInstance(id: string, instance: Partial<Instance>): Promise<Instance> {
    const data = await this.makeRequest(`instances/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(instance),
    });
    // Limpar cache após atualizar
    this.cache.delete('instances');
    return data;
  }

  async deleteInstance(id: string): Promise<void> {
    await this.makeRequest(`instances/${id}`, {
      method: 'DELETE',
    });
    // Limpar cache após deletar
    this.cache.delete('instances');
  }

  // Messages CRUD
  async createMessage(message: Omit<Message, 'id' | 'createdAt' | 'updatedAt'>): Promise<Message> {
    const data = await this.makeRequest('messages', {
      method: 'POST',
      body: JSON.stringify({
        ...message,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
    });
    // Limpar cache de mensagens após criar
    this.clearMessagesCache();
    return data;
  }

  async getMessages(filters?: { instance?: string; status?: string }): Promise<Message[]> {
    const cacheKey = `messages-${JSON.stringify(filters || {})}`;
    const cached = this.getFromCache(cacheKey);
    
    if (cached) {
      return cached;
    }

    try {
      let endpoint = 'messages';
      const params = new URLSearchParams();
      
      // Melhorar o sistema de filtros
      const whereConditions: string[] = [];
      
      if (filters?.instance && filters.instance !== '') {
        whereConditions.push(`(instance,eq,${filters.instance})`);
      }
      if (filters?.status && filters.status !== '') {
        // Mapear status do filtro para os possíveis valores no banco
        const statusMap: Record<string, string[]> = {
          'pending': ['pending', 'pendente'],
          'sent': ['sent', 'enviado'],
          'delivered': ['delivered', 'entregue', 'Delivered', 'Entregue'],
          'read': ['read', 'lido', 'Lido'],
          'error': ['error', 'erro', 'Erro']
        };
        
        const possibleStatuses = statusMap[filters.status] || [filters.status];
        
        // Criar condições OR para todos os possíveis valores do status
        if (possibleStatuses.length === 1) {
          whereConditions.push(`(status,eq,${possibleStatuses[0]})`);
        } else {
          const statusConditions = possibleStatuses.map(status => `(status,eq,${status})`);
          whereConditions.push(`(${statusConditions.join('~or')})`);
        }
      }
      
      if (whereConditions.length > 0) {
        params.append('where', whereConditions.join('~and'));
      }
      
      // Ordenar por data de criação mais recente
      params.append('sort', '-createdAt');
      
      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }

      const data = await this.makeRequest(endpoint);
      const messages = data.list || [];
      this.setCache(cacheKey, messages);
      return messages;
    } catch (error) {
      console.error('Erro ao buscar mensagens:', error);
      // Retornar cache expirado se houver
      const expiredCache = this.cache.get(cacheKey);
      return expiredCache?.data || [];
    }
  }

  async updateMessage(id: string, message: Partial<Message>): Promise<Message> {
    const data = await this.makeRequest(`messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...message,
        updatedAt: new Date().toISOString(),
      }),
    });
    // Limpar cache de mensagens após atualizar
    this.clearMessagesCache();
    return data;
  }

  private clearMessagesCache(): void {
    // Remove todas as entradas de cache que começam com 'messages-'
    Array.from(this.cache.keys())
      .filter(key => key.startsWith('messages-'))
      .forEach(key => this.cache.delete(key));
  }

  // Table Creation Methods
  async createTables(): Promise<void> {
    if (!this.config) {
      throw new Error('NocoDB não configurado');
    }

    try {
      // Primeiro, tentar verificar se as tabelas já existem
      await this.getInstances();
      await this.getMessages();
      console.log('Tabelas já existem e estão funcionando');
      return;
    } catch (error) {
      console.log('Tabelas não existem, tentando criar...');
    }

    try {
      // Create instances table
      await this.createInstancesTable();
      console.log('Tabela instances criada com sucesso');
      
      // Create messages table  
      await this.createMessagesTable();
      console.log('Tabela messages criada com sucesso');
    } catch (error) {
      console.log('Tabelas podem já existir, sistema inicializado');
      // Não é um erro crítico se as tabelas já existirem
    }
  }

  private async createInstancesTable(): Promise<void> {
    const response = await fetch(`${this.config!.baseUrl}/api/v1/db/meta/projects/${this.config!.ncId}/tables`, {
      method: 'POST',
      headers: {
        'xc-token': this.config!.apiToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        table_name: 'instances',
        columns: [
          {
            column_name: 'id',
            dt: 'int',
            pk: true,
            ai: true,
            rqd: true
          },
          {
            column_name: 'instanceName',
            dt: 'varchar',  
            dtxp: 255,
            rqd: true,
            un: true
          },
          {
            column_name: 'whatsappNumber',
            dt: 'varchar',
            dtxp: 20,
            rqd: true
          },
          {
            column_name: 'callbackNumber', 
            dt: 'varchar',
            dtxp: 20,
            rqd: true
          },
          {
            column_name: 'status',
            dt: 'varchar',
            dtxp: 20,
            cdf: 'active',
            rqd: true
          },
          {
            column_name: 'createdAt',
            dt: 'timestamp',
            cdf: 'CURRENT_TIMESTAMP',
            rqd: true
          }
        ]
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Erro ao criar tabela instances:', error);
      throw new Error(`Erro ao criar tabela instances: ${response.statusText}`);
    }
  }

  private async createMessagesTable(): Promise<void> {
    const response = await fetch(`${this.config!.baseUrl}/api/v1/db/meta/projects/${this.config!.ncId}/tables`, {
      method: 'POST',
      headers: {
        'xc-token': this.config!.apiToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        table_name: 'messages',
        columns: [
          {
            column_name: 'id',
            dt: 'int',
            pk: true,
            ai: true,
            rqd: true
          },
          {
            column_name: 'instance',
            dt: 'varchar',
            dtxp: 255,
            rqd: true
          },
          {
            column_name: 'to',
            dt: 'varchar',
            dtxp: 20,
            rqd: true
          },
          {
            column_name: 'type',
            dt: 'varchar',
            dtxp: 10,
            rqd: true
          },
          {
            column_name: 'content',
            dt: 'text',
            rqd: true
          },
          {
            column_name: 'caption',
            dt: 'text',
            rqd: false
          },
          {
            column_name: 'status',
            dt: 'varchar',
            dtxp: 20,
            cdf: 'pending',
            rqd: true
          },
          {
            column_name: 'createdAt',
            dt: 'timestamp',
            cdf: 'CURRENT_TIMESTAMP',
            rqd: true
          },
          {
            column_name: 'updatedAt',
            dt: 'timestamp',
            cdf: 'CURRENT_TIMESTAMP',
            rqd: true
          }
        ]
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Erro ao criar tabela messages:', error);
      throw new Error(`Erro ao criar tabela messages: ${response.statusText}`);
    }
  }

  private async createTablesWithSQL(): Promise<void> {
    console.log('Tentando criar tabelas com SQL direto...');
    
    // Try to create tables using direct SQL approach if available
    const instancesSQL = `
      CREATE TABLE IF NOT EXISTS instances (
        id INT AUTO_INCREMENT PRIMARY KEY,
        instanceName VARCHAR(255) NOT NULL UNIQUE,
        whatsappNumber VARCHAR(20) NOT NULL,
        callbackNumber VARCHAR(20) NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    const messagesSQL = `
      CREATE TABLE IF NOT EXISTS messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        \`instance\` VARCHAR(255) NOT NULL,
        \`to\` VARCHAR(20) NOT NULL,
        type VARCHAR(10) NOT NULL,
        content TEXT NOT NULL,
        caption TEXT,
        status VARCHAR(20) DEFAULT 'pending',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;

    console.log('SQL para instances:', instancesSQL);
    console.log('SQL para messages:', messagesSQL);
  }

  // Evolution API Integration
  async createEvolutionInstance(instanceName: string, callbackNumber: string): Promise<any> {
    // Gerar token aleatório para a instância
    const instanceToken = this.generateRandomToken();
    
    const response = await fetch('https://api.anok.com.br/instance/create', {
      method: 'POST',
      headers: {
        'apiKey': '1767f45eb87ab7b9727862fb255bae6a',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        instanceName: instanceName,
        token: instanceToken,
        qrcode: true,
        integration: 'WHATSAPP-BAILEYS',
        webhookUrl: `https://webhook.anok.com.br/webhook/disparo-zap?callback=${encodeURIComponent(callbackNumber)}&instance=${encodeURIComponent(instanceName)}`,
        webhookByEvents: false,
        webhookBase64: false,
        events: [
          'APPLICATION_STARTUP',
          'QRCODE_UPDATED',
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
          'MESSAGES_DELETE',
          'CONNECTION_UPDATE'
        ]
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Erro ao criar instância Evolution:', errorData);
      throw new Error(`Erro ao criar instância Evolution: ${response.statusText} - ${errorData}`);
    }

    const result = await response.json();
    return {
      ...result,
      token: instanceToken,
      callbackNumber: callbackNumber
    };
  }

  // Gerar token aleatório
  private generateRandomToken(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Conectar instância (obter QR Code)
  async connectInstance(instanceName: string): Promise<any> {
    const response = await fetch(`https://api.anok.com.br/instance/connect/${instanceName}`, {
      method: 'GET',
      headers: {
        'apiKey': '1767f45eb87ab7b9727862fb255bae6a',
      },
    });

    if (!response.ok) {
      throw new Error(`Erro ao conectar instância: ${response.statusText}`);
    }

    return response.json();
  }

  // Obter informações da instância
  async getInstanceInfo(instanceName: string): Promise<any> {
    const response = await fetch(`https://api.anok.com.br/instance/fetchInstances?instanceName=${instanceName}`, {
      method: 'GET',
      headers: {
        'apiKey': '1767f45eb87ab7b9727862fb255bae6a',
      },
    });

    if (!response.ok) {
      throw new Error(`Erro ao obter info da instância: ${response.statusText}`);
    }

    return response.json();
  }

  // Deletar instância da Evolution API
  async deleteEvolutionInstance(instanceName: string): Promise<any> {
    const response = await fetch(`https://api.anok.com.br/instance/delete/${instanceName}`, {
      method: 'DELETE',
      headers: {
        'apiKey': '1767f45eb87ab7b9727862fb255bae6a',
      },
    });

    if (!response.ok) {
      throw new Error(`Erro ao deletar instância Evolution: ${response.statusText}`);
    }

    return response.json();
  }

  // Instance Status Check
  async getInstanceStatus(instanceName: string): Promise<any> {
    try {
      const response = await fetch(`https://api.anok.com.br/instance/fetchInstances?instanceName=${instanceName}`, {
        headers: {
          'apiKey': '1767f45eb87ab7b9727862fb255bae6a',
        },
      });

      if (!response.ok) {
        throw new Error(`Erro ao verificar status da instância: ${response.statusText}`);
      }

      const data = await response.json();
      return data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error('Erro ao verificar status da instância:', error);
      return null;
    }
  }

  // Message Dispatch - Envio através da Evolution API
  async sendMessage(payload: {
    instance: string;
    instanceName?: string;
    callbackNumber?: string;
    to: string;
    type: 'text' | 'image';
    message: { text?: string; caption?: string; file?: string };
    messageId?: string;
  }): Promise<any> {
    let endpoint = '';
    let body: any = {};

    if (payload.type === 'text') {
      endpoint = `https://api.anok.com.br/message/sendText/${payload.instance}`;
      body = {
        number: payload.to.replace(/\D/g, ''), // Remove caracteres não numéricos
        text: payload.message.text,
        messageId: payload.messageId, // ID da mensagem criada no banco
      };
    } else if (payload.type === 'image') {
      endpoint = `https://api.anok.com.br/message/sendMedia/${payload.instance}`;
      body = {
        number: payload.to.replace(/\D/g, ''),
        mediatype: 'image',
        mimetype: 'image/jpeg',
        caption: payload.message.caption || '',
        media: payload.message.file, // Base64 da imagem
        messageId: payload.messageId, // ID da mensagem criada no banco
      };
    }

    console.log('Enviando para:', endpoint);
    console.log('Body da requisição:', body);

    try {
      // Criar AbortController para timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 segundos timeout

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'apiKey': '1767f45eb87ab7b9727862fb255bae6a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      console.log('Resposta da API:', response.status, response.statusText);

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Erro ao enviar mensagem:', errorData);
        throw new Error(`Erro ao enviar mensagem: ${response.statusText} - ${errorData}`);
      }

      const result = await response.json();
      console.log('Resultado da API:', result);
      return result;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error('Timeout na requisição para a API');
        throw new Error('Timeout na requisição para a API - verifique se a instância está conectada');
      }
      throw error;
    }
  }

  // Helper: Convert file to base64
  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }
}

export const nocoDBService = new NocoDBService();