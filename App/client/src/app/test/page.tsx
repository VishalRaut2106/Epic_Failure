'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TestPage() {
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [wsStatus, setWsStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [messages, setMessages] = useState<string[]>([]);

  const serverUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8000/ws/test-client';
  const httpUrl = serverUrl.replace('ws://', 'http://').replace('/ws/test-client', '/stats');

  useEffect(() => {
    // Check HTTP endpoint
    fetch(httpUrl)
      .then(res => res.json())
      .then(data => {
        setServerStatus('online');
        addMessage(`✅ Server is online: ${JSON.stringify(data)}`);
      })
      .catch(err => {
        setServerStatus('offline');
        addMessage(`❌ Server is offline: ${err.message}`);
      });
  }, [httpUrl]);

  const addMessage = (msg: string) => {
    setMessages(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const connectWebSocket = () => {
    if (ws?.readyState === WebSocket.OPEN) {
      addMessage('Already connected');
      return;
    }

    addMessage(`Connecting to: ${serverUrl}`);
    setWsStatus('connecting');

    const websocket = new WebSocket(serverUrl);

    websocket.onopen = () => {
      setWsStatus('connected');
      addMessage('✅ WebSocket connected!');
    };

    websocket.onmessage = (event) => {
      addMessage(`📨 Received: ${event.data}`);
    };

    websocket.onerror = (error) => {
      addMessage(`❌ WebSocket error: ${error}`);
    };

    websocket.onclose = (event) => {
      setWsStatus('disconnected');
      addMessage(`WebSocket closed (code: ${event.code}, reason: ${event.reason})`);
    };

    setWs(websocket);
  };

  const disconnectWebSocket = () => {
    if (ws) {
      ws.close();
      setWs(null);
    }
  };

  return (
    <div className="container mx-auto p-8">
      <Card>
        <CardHeader>
          <CardTitle>Connection Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={`h-3 w-3 rounded-full ${
                serverStatus === 'online' ? 'bg-green-500' : 
                serverStatus === 'offline' ? 'bg-red-500' : 'bg-yellow-500'
              }`} />
              <span>HTTP Server: {serverStatus}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`h-3 w-3 rounded-full ${
                wsStatus === 'connected' ? 'bg-green-500' : 
                wsStatus === 'connecting' ? 'bg-yellow-500' : 'bg-gray-500'
              }`} />
              <span>WebSocket: {wsStatus}</span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm text-gray-600">Server URL: {serverUrl}</p>
            <p className="text-sm text-gray-600">HTTP URL: {httpUrl}</p>
          </div>

          <div className="flex gap-2">
            <Button onClick={connectWebSocket} disabled={wsStatus === 'connected'}>
              Connect WebSocket
            </Button>
            <Button onClick={disconnectWebSocket} variant="destructive" disabled={wsStatus === 'disconnected'}>
              Disconnect
            </Button>
          </div>

          <div className="mt-4">
            <h3 className="font-semibold mb-2">Messages:</h3>
            <div className="bg-gray-100 p-4 rounded max-h-64 overflow-y-auto font-mono text-xs">
              {messages.map((msg, i) => (
                <div key={i}>{msg}</div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
