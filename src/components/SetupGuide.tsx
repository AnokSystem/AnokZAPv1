import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Database, Table, Code, Info, CheckCircle } from "lucide-react";

export const SetupGuide = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5" />
            Guia de Configuração NocoDB
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Sistema já configurado com NocoDB! As tabelas abaixo devem existir no banco de dados.
            </AlertDescription>
          </Alert>

          <Tabs defaultValue="tables" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="tables">Tabelas</TabsTrigger>
              <TabsTrigger value="apis">APIs</TabsTrigger>
              <TabsTrigger value="config">Configuração</TabsTrigger>
            </TabsList>

            <TabsContent value="tables" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Table className="w-5 h-5" />
                    Tabela: instances
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-600">
                    Armazena as instâncias da Evolution API configuradas.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="font-medium">Campos:</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>id</span>
                          <Badge variant="outline">Primary Key</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>instanceName</span>
                          <Badge variant="secondary">String, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>whatsappNumber</span>
                          <Badge variant="secondary">String, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>callbackNumber</span>
                          <Badge variant="secondary">String, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>status</span>
                          <Badge variant="secondary">String, Default: 'active'</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>createdAt</span>
                          <Badge variant="outline">DateTime, Auto</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2">SQL:</h4>
                      <pre className="text-xs text-gray-700 whitespace-pre-wrap">
{`CREATE TABLE instances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  instanceName VARCHAR(255) NOT NULL UNIQUE,
  whatsappNumber VARCHAR(20) NOT NULL,
  callbackNumber VARCHAR(20) NOT NULL,
  status ENUM('active', 'inactive') DEFAULT 'active',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`}
                      </pre>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Table className="w-5 h-5" />
                    Tabela: messages
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-600">
                    Armazena todas as mensagens enviadas através do sistema.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="font-medium">Campos:</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>id</span>
                          <Badge variant="outline">Primary Key</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>instance</span>
                          <Badge variant="secondary">String, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>to</span>
                          <Badge variant="secondary">String, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>type</span>
                          <Badge variant="secondary">String, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>content</span>
                          <Badge variant="secondary">Text, Required</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>caption</span>
                          <Badge variant="outline">Text, Optional</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>status</span>
                          <Badge variant="secondary">String, Default: 'pending'</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>createdAt</span>
                          <Badge variant="outline">DateTime, Auto</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>updatedAt</span>
                          <Badge variant="outline">DateTime, Auto</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2">SQL:</h4>
                      <pre className="text-xs text-gray-700 whitespace-pre-wrap">
{`CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  instance VARCHAR(255) NOT NULL,
  \`to\` VARCHAR(20) NOT NULL,
  type ENUM('text', 'image') NOT NULL,
  content TEXT NOT NULL,
  caption TEXT,
  status ENUM('pending', 'sent', 'delivered', 'read', 'error') DEFAULT 'pending',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_instance (instance),
  INDEX idx_status (status),
  INDEX idx_created (createdAt)
);`}
                      </pre>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="apis" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="w-5 h-5" />
                    APIs Integradas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="border rounded-lg p-4">
                      <h4 className="font-medium mb-2">Evolution API</h4>
                      <div className="text-sm space-y-1">
                        <p><strong>Endpoint:</strong> https://api.anok.com.br</p>
                        <p><strong>Função:</strong> Criação de instâncias WhatsApp</p>
                        <p><strong>API Key:</strong> 1767f45eb87ab7b9727862fb255bae6a</p>
                      </div>
                    </div>
                    
                    <div className="border rounded-lg p-4">
                      <h4 className="font-medium mb-2">Webhook Disparos</h4>
                      <div className="text-sm space-y-1">
                        <p><strong>Endpoint:</strong> https://webhook.anok.com.br/webhook/disparo-zap</p>
                        <p><strong>Função:</strong> Envio de mensagens WhatsApp</p>
                        <p><strong>Método:</strong> POST</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="config" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="w-5 h-5" />
                    Configuração NocoDB
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <h4 className="font-medium">Credenciais Atuais:</h4>
                      <div className="text-sm space-y-2">
                        <div className="flex justify-between">
                          <span>URL Base:</span>
                          <span className="font-mono">https://nocodb.anok.com.br</span>
                        </div>
                        <div className="flex justify-between">
                          <span>NC ID:</span>
                          <span className="font-mono">poizl7o2y8antw2</span>
                        </div>
                        <div className="flex justify-between">
                          <span>API Token:</span>
                          <span className="font-mono">kgcvbdHL3XMCNdib...</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="font-medium">Funcionalidades:</h4>
                      <div className="text-sm space-y-1">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Gerenciamento de Instâncias</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Envio de Mensagens</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Histórico Completo</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>Dashboard Analytics</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};