/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */

import React, {
    createContext,
    useContext,
    useRef,
    useCallback,
    useState,
    ReactNode
} from 'react';

interface WordTiming {
    word: string;
    start_time: number;
    end_time: number;
}

interface WebSocketMessage {
    status?: string;
    client_id?: string;
    interrupt?: boolean;
    transcription?: string;
    ai_response?: string;
    audio?: string;
    word_timings?: WordTiming[];
    sample_rate?: number;
    method?: string;
    audio_complete?: boolean;
    error?: string;
    type?: string;
}

interface WebSocketContextType {
    isConnected: boolean;
    isConnecting: boolean;
    connect: () => Promise<void>;
    disconnect: () => void;
    sendAudioSegment: (audioData: ArrayBuffer) => void;
    sendImage: (imageData: string) => void;
    sendAudioWithImage: (audioData: ArrayBuffer, imageData: string) => void;
    sendTextQuery: (text: string, imageData?: string) => void;
    sendContext: (context: string) => void;
    sendInterrupt: () => void;
    onAudioReceived: (
        callback: (
            audioData: string,
            timingData?: any,
            sampleRate?: number,
            method?: string
        ) => void
    ) => void;
    onInterrupt: (callback: () => void) => void;
    onError: (callback: (error: string) => void) => void;
    onStatusChange: (
        callback: (status: 'connected' | 'disconnected' | 'connecting') => void
    ) => void;
    onTranscription: (callback: (text: string) => void) => void;
    onAIResponse: (callback: (text: string) => void) => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

export const useWebSocketContext = () => {
    const context = useContext(WebSocketContext);
    if (!context) {
        throw new Error(
            'useWebSocketContext must be used within a WebSocketProvider'
        );
    }
    return context;
};

interface WebSocketProviderProps {
    children: ReactNode;
    serverUrl?: string;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({
    children,
    serverUrl = 'ws://127.0.0.1:8000/ws/test-client'
}) => {
    const wsRef = useRef<WebSocket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);

    // Callback refs
    const audioReceivedCallbackRef = useRef<
        | ((
            audioData: string,
            timingData?: any,
            sampleRate?: number,
            method?: string
        ) => void)
        | null
    >(null);
    const interruptCallbackRef = useRef<(() => void) | null>(null);
    const errorCallbackRef = useRef<((error: string) => void) | null>(null);
    const statusChangeCallbackRef = useRef<
        ((status: 'connected' | 'disconnected' | 'connecting') => void) | null
    >(null);
    const transcriptionCallbackRef = useRef<((text: string) => void) | null>(null);
    const aiResponseCallbackRef = useRef<((text: string) => void) | null>(null);

    const connect = useCallback(async () => {
        if (wsRef.current?.readyState === WebSocket.OPEN) return;

        try {
            setIsConnecting(true);
            statusChangeCallbackRef.current?.('connecting');

            console.log(`Attempting to connect to WebSocket: ${serverUrl}`);

            wsRef.current = new WebSocket(serverUrl);

            wsRef.current.onopen = () => {
                setIsConnected(true);
                setIsConnecting(false);
                statusChangeCallbackRef.current?.('connected');
                console.log('✅ WebSocket connected successfully');
            };

            wsRef.current.onmessage = (event) => {
                try {
                    const data: WebSocketMessage = JSON.parse(event.data);
                    console.log('WebSocket message received:', data);

                    if (data.status === 'connected') {
                        console.log(
                            `Server confirmed connection. Client ID: ${data.client_id}`
                        );
                    } else if (data.interrupt) {
                        console.log('Received interrupt signal');
                        interruptCallbackRef.current?.();
                    } else if (data.transcription) {
                        console.log('User said:', data.transcription);
                        transcriptionCallbackRef.current?.(data.transcription);
                        if ((window as any).addUserSubtitle) {
                            (window as any).addUserSubtitle(data.transcription);
                        }
                    } else if (data.ai_response) {
                        console.log('AI response:', data.ai_response);
                        aiResponseCallbackRef.current?.(data.ai_response);
                        if ((window as any).addAISubtitle) {
                            (window as any).addAISubtitle(data.ai_response);
                        }
                    } else if (data.audio) {
                        let timingData = null;

                        if (data.word_timings) {
                            timingData = {
                                words: data.word_timings.map((wt) => wt.word),
                                word_times: data.word_timings.map((wt) => wt.start_time),
                                word_durations: data.word_timings.map(
                                    (wt) => wt.end_time - wt.start_time
                                )
                            };
                            console.log('Converted timing data:', timingData);
                        }

                        console.log('Calling audioReceivedCallback with:', {
                            audioLength: data.audio.length,
                            timingData,
                            sampleRate: data.sample_rate || 24000,
                            method: data.method || 'unknown'
                        });

                        audioReceivedCallbackRef.current?.(
                            data.audio,
                            timingData,
                            data.sample_rate || 24000,
                            data.method || 'unknown'
                        );
                    } else if (data.audio_complete) {
                        console.log('Audio processing complete');
                    } else if (data.error) {
                        errorCallbackRef.current?.(data.error);
                    } else if (data.type === 'ping') {
                        // Keepalive ping - no action needed
                    }
                } catch (e) {
                    console.log('Non-JSON message:', event.data);
                }
            };

            wsRef.current.onerror = (error) => {
                console.error('❌ WebSocket error:', error);
                console.error('WebSocket URL:', serverUrl);
                console.error('WebSocket readyState:', wsRef.current?.readyState);
                errorCallbackRef.current?.('WebSocket connection error');
            };

            wsRef.current.onclose = (event) => {
                setIsConnected(false);
                setIsConnecting(false);
                statusChangeCallbackRef.current?.('disconnected');
                console.log('WebSocket disconnected', {
                    code: event.code,
                    reason: event.reason,
                    wasClean: event.wasClean
                });
            };
        } catch (error) {
            console.error('❌ Failed to create WebSocket:', error);
            setIsConnecting(false);
            errorCallbackRef.current?.('Failed to connect to WebSocket server');
        }
    }, [serverUrl]);

    const disconnect = useCallback(() => {
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
    }, []);

    const sendAudioSegment = useCallback((audioData: ArrayBuffer) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            const bytes = new Uint8Array(audioData);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            const base64Audio = btoa(binary);

            const message = {
                audio_segment: base64Audio
            };

            wsRef.current.send(JSON.stringify(message));
            console.log(`Sent audio segment: ${audioData.byteLength} bytes`);
        }
    }, []);

    const sendImage = useCallback((imageData: string) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            const message = {
                image: imageData
            };

            wsRef.current.send(JSON.stringify(message));
            console.log('Sent image to server');
        }
    }, []);

    const sendAudioWithImage = useCallback(
        (audioData: ArrayBuffer, imageData: string) => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                const bytes = new Uint8Array(audioData);
                let binary = '';
                for (let i = 0; i < bytes.byteLength; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                const base64Audio = btoa(binary);

                const message = {
                    audio_segment: base64Audio,
                    image: imageData
                };

                wsRef.current.send(JSON.stringify(message));
                console.log(`Sent audio + image: ${audioData.byteLength} bytes audio`);
            }
        },
        []
    );

    const sendTextQuery = useCallback(
        (text: string, imageData?: string) => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                const message = imageData
                    ? { text_query: text, image: imageData }
                    : { text_query: text };
                wsRef.current.send(JSON.stringify(message));
                console.log('Sent text query to server:', text);
            }
        },
        []
    );

    const sendContext = useCallback(
        (context: string) => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                const message = { system_context: context };
                wsRef.current.send(JSON.stringify(message));
                console.log('Sent system context to server');
            }
        },
        []
    );

    const sendInterrupt = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ interrupt: true }));
            console.log('Sent interrupt to server');
        }
    }, []);

    const onAudioReceived = useCallback(
        (
            callback: (
                audioData: string,
                timingData?: any,
                sampleRate?: number,
                method?: string
            ) => void
        ) => {
            audioReceivedCallbackRef.current = callback;
        },
        []
    );

    const onInterrupt = useCallback((callback: () => void) => {
        interruptCallbackRef.current = callback;
    }, []);

    const onError = useCallback((callback: (error: string) => void) => {
        errorCallbackRef.current = callback;
    }, []);

    const onStatusChange = useCallback(
        (
            callback: (status: 'connected' | 'disconnected' | 'connecting') => void
        ) => {
            statusChangeCallbackRef.current = callback;
        },
        []
    );

    const onTranscription = useCallback((callback: (text: string) => void) => {
        transcriptionCallbackRef.current = callback;
    }, []);

    const onAIResponse = useCallback((callback: (text: string) => void) => {
        aiResponseCallbackRef.current = callback;
    }, []);

    const value: WebSocketContextType = {
        isConnected,
        isConnecting,
        connect,
        disconnect,
        sendAudioSegment,
        sendImage,
        sendAudioWithImage,
        sendTextQuery,
        sendContext,
        sendInterrupt,
        onAudioReceived,
        onInterrupt,
        onError,
        onStatusChange,
        onTranscription,
        onAIResponse
    };

    return (
        <WebSocketContext.Provider value={value}>
            {children}
        </WebSocketContext.Provider>
    );
};
