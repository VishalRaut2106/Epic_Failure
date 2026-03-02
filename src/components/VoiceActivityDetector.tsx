/* eslint-disable @typescript-eslint/no-unused-vars */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
    Mic,
    MicOff,
} from 'lucide-react';
import { useWebSocketContext } from '../contexts/WebSocketContext';

interface VADConfig {
    energyThreshold: number;
    conversationBreakDuration: number;
    minSpeechDuration: number;
    maxSpeechDuration: number;
    sampleRate: number;
}

interface VoiceActivityDetectorProps {
    cameraStream?: MediaStream | null;
}

const VoiceActivityDetector: React.FC<VoiceActivityDetectorProps> = ({
    cameraStream
}) => {
    const [isListening, setIsListening] = useState(false);
    const [_currentEnergy, setCurrentEnergy] = useState(0);
    const [_isSpeechActive, setIsSpeechActive] = useState(false);
    const [_transmissionMode, setTransmissionMode] = useState<
        'audio' | 'audio+image' | 'none'
    >('none');
    const [_transmissionHistory, setTransmissionHistory] = useState<
        Array<{
            timestamp: Date;
            type: 'audio' | 'audio+image';
            audioSize: number;
            imageSize?: number;
        }>
    >([]);

    const [config, _setConfig] = useState<VADConfig>({
        energyThreshold: 0.02,
        conversationBreakDuration: 2.5,
        minSpeechDuration: 0.8,
        maxSpeechDuration: 15,
        sampleRate: 16000
    });

    // Audio processing refs
    const audioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const workletNodeRef = useRef<AudioWorkletNode | null>(null);

    // Speech detection state
    const audioBufferRef = useRef<Float32Array[]>([]);
    const silenceFramesRef = useRef(0);
    const speechFramesRef = useRef(0);
    const isInSpeechRef = useRef(false);
    const speechStartTimeRef = useRef(0);

    // WebSocket integration
    const {
        isConnected,
        connect,
        sendAudioSegment,
        sendImage: _sendImage,
        sendAudioWithImage
    } = useWebSocketContext();

    // Auto-connect to WebSocket on mount
    useEffect(() => {
        connect();
    }, [connect]);

    // Update transmission mode based on camera stream
    useEffect(() => {
        if (!isListening) {
            setTransmissionMode('none');
        } else if (cameraStream) {
            setTransmissionMode('audio+image');
        } else {
            setTransmissionMode('audio');
        }
    }, [isListening, cameraStream]);

    // Capture image from camera stream
    const captureImageFromStream = useCallback((): {
        data: string;
        size: number;
    } | null => {
        if (!cameraStream) return null;

        try {
            const existingVideo = document.querySelector(
                'video[autoplay]'
            ) as HTMLVideoElement;

            if (
                existingVideo &&
                existingVideo.videoWidth > 0 &&
                existingVideo.videoHeight > 0
            ) {
                const canvas = document.createElement('canvas');
                const aspectRatio =
                    existingVideo.videoWidth / existingVideo.videoHeight;
                canvas.width = 320;
                canvas.height = Math.round(320 / aspectRatio);

                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(existingVideo, 0, 0, canvas.width, canvas.height);

                    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                    const base64Data = dataUrl.split(',')[1];
                    const size = base64Data.length * 0.75;

                    console.log(
                        `📸 Captured from existing video: ${canvas.width}x${canvas.height}, ${size.toFixed(0)} bytes`
                    );

                    return { data: base64Data, size };
                }
            }

            console.warn('No suitable video element found for capture');
            return null;
        } catch (error) {
            console.error('Error capturing from existing video:', error);
            return null;
        }
    }, [cameraStream]);

    // Enhanced audio sending with transmission tracking
    const createAndSendAudio = useCallback(
        (audioBuffers: Float32Array[]) => {
            if (!isConnected) return;

            const totalLength = audioBuffers.reduce(
                (sum, buffer) => sum + buffer.length,
                0
            );
            const combinedBuffer = new Float32Array(totalLength);

            let offset = 0;
            for (const buffer of audioBuffers) {
                combinedBuffer.set(buffer, offset);
                offset += buffer.length;
            }

            // Convert Float32 to Int16
            const int16Buffer = new Int16Array(combinedBuffer.length);
            for (let i = 0; i < combinedBuffer.length; i++) {
                int16Buffer[i] = Math.max(
                    -32768,
                    Math.min(32767, combinedBuffer[i] * 32767)
                );
            }

            const audioData = int16Buffer.buffer;
            const audioSize = audioData.byteLength;

            // Send with or without image based on camera state
            const imageCapture = captureImageFromStream();

            const transmission = {
                timestamp: new Date(),
                audioSize,
                type: imageCapture ? ('audio+image' as const) : ('audio' as const),
                imageSize: imageCapture?.size
            };

            if (imageCapture) {
                sendAudioWithImage(audioData, imageCapture.data);
                console.log('Sent audio + image to server', {
                    audioSize: audioSize,
                    imageSize: imageCapture.size
                });
            } else {
                sendAudioSegment(audioData);
                console.log('Sent audio to server', { audioSize });
            }

            setTransmissionHistory((prev) => [...prev, transmission].slice(-20));
        },
        [isConnected, sendAudioSegment, sendAudioWithImage, captureImageFromStream]
    );

    // Initialize audio worklet
    const initializeAudioWorklet = useCallback(async () => {
        try {
            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContext({
                    sampleRate: config.sampleRate
                });
            }

            const audioContext = audioContextRef.current;

            const workletCode = `
        class VoiceActivityProcessor extends AudioWorkletProcessor {
          constructor() {
            super();
            this.bufferSize = 1024;
            this.buffer = new Float32Array(this.bufferSize);
            this.bufferIndex = 0;
          }

          process(inputs, outputs, parameters) {
            const input = inputs[0];
            
            if (input.length > 0) {
              const inputChannel = input[0];
              
              for (let i = 0; i < inputChannel.length; i++) {
                this.buffer[this.bufferIndex] = inputChannel[i];
                this.bufferIndex++;
                
                if (this.bufferIndex >= this.bufferSize) {
                  let sum = 0;
                  for (let j = 0; j < this.bufferSize; j++) {
                    sum += this.buffer[j] * this.buffer[j];
                  }
                  const energy = Math.sqrt(sum / this.bufferSize);
                  
                  this.port.postMessage({
                    type: 'audioData',
                    energy: energy,
                    audioData: new Float32Array(this.buffer)
                  });
                  
                  this.bufferIndex = 0;
                }
              }
            }
            
            return true;
          }
        }

        registerProcessor('voice-activity-processor', VoiceActivityProcessor);
      `;

            const blob = new Blob([workletCode], { type: 'application/javascript' });
            const workletUrl = URL.createObjectURL(blob);
            await audioContext.audioWorklet.addModule(workletUrl);
            URL.revokeObjectURL(workletUrl);

            return audioContext;
        } catch (error) {
            console.error('Failed to initialize audio worklet:', error);
            throw error;
        }
    }, [config.sampleRate]);

    // Process audio data for speech detection
    const processAudioData = useCallback(
        (energy: number, audioData: Float32Array) => {
            setCurrentEnergy(energy);

            const {
                energyThreshold,
                conversationBreakDuration,
                minSpeechDuration,
                maxSpeechDuration,
                sampleRate
            } = config;

            const conversationBreakFrames = Math.floor(
                (conversationBreakDuration * sampleRate) / 1024
            );
            const minSpeechFrames = Math.floor(
                (minSpeechDuration * sampleRate) / 1024
            );
            const maxSpeechFrames = Math.floor(
                (maxSpeechDuration * sampleRate) / 1024
            );

            audioBufferRef.current.push(new Float32Array(audioData));

            if (energy > energyThreshold) {
                if (!isInSpeechRef.current) {
                    console.log('🎤 Speech started');
                    isInSpeechRef.current = true;
                    speechStartTimeRef.current = Date.now();
                    setIsSpeechActive(true);
                }
                speechFramesRef.current++;
                silenceFramesRef.current = 0;
            } else {
                if (isInSpeechRef.current) {
                    silenceFramesRef.current++;

                    if (
                        silenceFramesRef.current >= conversationBreakFrames &&
                        speechFramesRef.current >= minSpeechFrames
                    ) {
                        console.log('💾 Saving speech segment');
                        createAndSendAudio(audioBufferRef.current);

                        speechFramesRef.current = 0;
                        silenceFramesRef.current = 0;
                        isInSpeechRef.current = false;
                        audioBufferRef.current = [];
                        setIsSpeechActive(false);
                    }
                }
            }

            // Handle max duration
            if (isInSpeechRef.current && speechFramesRef.current >= maxSpeechFrames) {
                console.log('⏰ Max duration reached, saving segment');
                createAndSendAudio(audioBufferRef.current);

                speechStartTimeRef.current = Date.now();
                speechFramesRef.current = 0;
                silenceFramesRef.current = 0;
                audioBufferRef.current = [new Float32Array(audioData)];
            }

            // Prevent buffer overflow during long silences
            if (
                !isInSpeechRef.current &&
                audioBufferRef.current.length > conversationBreakFrames * 2
            ) {
                audioBufferRef.current = audioBufferRef.current.slice(
                    -conversationBreakFrames
                );
            }
        },
        [config, createAndSendAudio]
    );

    // Start listening
    const startListening = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: config.sampleRate,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            mediaStreamRef.current = stream;
            const audioContext = await initializeAudioWorklet();
            const source = audioContext.createMediaStreamSource(stream);
            const workletNode = new AudioWorkletNode(
                audioContext,
                'voice-activity-processor'
            );
            workletNodeRef.current = workletNode;

            workletNode.port.onmessage = (event) => {
                const { type, energy, audioData } = event.data;
                if (type === 'audioData') {
                    processAudioData(energy, audioData);
                }
            };

            source.connect(workletNode);
            setIsListening(true);
            console.log('🚀 Started voice detection');
        } catch (error) {
            console.error('Failed to start listening:', error);
            alert('Failed to access microphone');
        }
    }, [config.sampleRate, initializeAudioWorklet, processAudioData]);

    // Stop listening
    const stopListening = useCallback(() => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }

        if (workletNodeRef.current) {
            workletNodeRef.current.disconnect();
            workletNodeRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        audioBufferRef.current = [];
        silenceFramesRef.current = 0;
        speechFramesRef.current = 0;
        isInSpeechRef.current = false;

        setIsListening(false);
        setCurrentEnergy(0);
        setIsSpeechActive(false);
        console.log('🛑 Stopped listening');
    }, []);

    // Toggle listening
    const toggleListening = useCallback(() => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    }, [isListening, startListening, stopListening]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopListening();
        };
    }, [stopListening]);

    return (
        <button
            onClick={toggleListening}
            className={`h-12 px-6 rounded-full font-medium shadow-md transition-all flex items-center justify-center ${isListening
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-indigo-500 hover:bg-indigo-600 text-white'
                }`}
            disabled={!isConnected}
        >
            {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            <span className="ml-2 hidden sm:inline">
                {!isConnected
                    ? 'Connecting...'
                    : isListening
                        ? 'Stop Microphone'
                        : 'Start Microphone'}
            </span>
        </button>
    );
};

export default VoiceActivityDetector;
