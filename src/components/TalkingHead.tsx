/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { useWebSocketContext } from '../contexts/WebSocketContext';

interface TalkingHeadProps {
    className?: string;
    cameraStream?: MediaStream | null;
    textToSpeak?: string;
}

const TalkingHead: React.FC<TalkingHeadProps> = ({
    className = '',
    textToSpeak
}) => {
    const avatarRef = useRef<HTMLDivElement>(null);
    const headRef = useRef<any>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioQueueRef = useRef<any[]>([]);
    const isPlayingAudioRef = useRef(false);

    const [isLoading, setIsLoading] = useState(true);
    const [, setStatus] = useState<{
        message: string;
        type: 'success' | 'error' | 'info';
    } | null>(null);

    const [selectedAvatar] = useState('F');
    const [selectedMood] = useState('neutral');
    const [scriptsLoaded, setScriptsLoaded] = useState(false);
    const [, setIsSpeaking] = useState(false);



    // Get WebSocket context
    const {
        connect,
        onAudioReceived,
        onInterrupt,
        onError,
        onStatusChange
    } = useWebSocketContext();

    const showStatus = (message: string, type: 'success' | 'error' | 'info') => {
        setStatus({ message, type });
        if (type === 'success' || type === 'info') {
            setTimeout(() => setStatus(null), 3000);
        }
    };

    // Initialize audio context
    const initAudioContext = useCallback(async () => {
        if (!audioContextRef.current) {
            audioContextRef.current = new AudioContext({ sampleRate: 22050 });
        }
        if (audioContextRef.current.state === 'suspended') {
            await audioContextRef.current.resume();
        }
    }, []);

    // Convert base64 to ArrayBuffer
    const base64ToArrayBuffer = useCallback((base64: string) => {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    }, []);

    // Convert Int16Array to Float32Array
    const int16ArrayToFloat32 = useCallback((int16Array: Int16Array) => {
        const float32Array = new Float32Array(int16Array.length);
        for (let i = 0; i < int16Array.length; i++) {
            float32Array[i] = int16Array[i] / 32768.0;
        }
        return float32Array;
    }, []);

    // Play next audio in queue
    const playNextAudio = useCallback(async () => {
        if (audioQueueRef.current.length === 0) {
            isPlayingAudioRef.current = false;
            setIsSpeaking(false);
            return;
        }

        isPlayingAudioRef.current = true;
        setIsSpeaking(true);

        const audioItem = audioQueueRef.current.shift();
        console.log('Playing audio item:', audioItem);

        try {
            if (
                headRef.current &&
                audioItem.timingData &&
                audioItem.timingData.words
            ) {
                const speakData = {
                    audio: audioItem.buffer,
                    words: audioItem.timingData.words,
                    wtimes: audioItem.timingData.word_times,
                    wdurations: audioItem.timingData.word_durations
                };

                console.log('Using TalkingHead with timing data:', speakData);
                headRef.current.speakAudio(speakData);

                setTimeout(() => {
                    console.log('TalkingHead audio finished, playing next...');
                    playNextAudio();
                }, audioItem.duration * 1000);
            } else if (headRef.current) {
                console.log('Using basic TalkingHead audio');
                headRef.current.speakAudio({ audio: audioItem.buffer });

                setTimeout(() => {
                    console.log('Basic TalkingHead audio finished, playing next...');
                    playNextAudio();
                }, audioItem.duration * 1000);
            } else {
                console.log('Using Web Audio API fallback');
                await initAudioContext();
                const source = audioContextRef.current!.createBufferSource();
                source.buffer = audioItem.buffer;
                source.connect(audioContextRef.current!.destination);
                source.onended = () => {
                    console.log('Web Audio finished, playing next...');
                    playNextAudio();
                };
                source.start();
            }
        } catch (error) {
            console.error('Error playing audio:', error);
            setTimeout(() => playNextAudio(), 100);
        }
    }, [initAudioContext]);

    // Handle textToSpeak prop change
    const lipsyncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (!textToSpeak || !headRef.current || !scriptsLoaded) return;
        if (!window.speechSynthesis) return;

        console.log('TalkingHead speaking text via browser TTS:', textToSpeak);

        window.speechSynthesis.cancel();
        if (lipsyncIntervalRef.current) {
            clearInterval(lipsyncIntervalRef.current);
            lipsyncIntervalRef.current = null;
        }

        setIsSpeaking(true);
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        const voices = window.speechSynthesis.getVoices();
        const englishVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Female'))
            || voices.find(v => v.lang.startsWith('en'))
            || voices[0];
        if (englishVoice) utterance.voice = englishVoice;

        const visemeSequence = [0.0, 0.3, 0.6, 0.9, 0.7, 0.4, 0.1, 0.5, 0.8, 0.6, 0.2];
        let visemeIndex = 0;

        utterance.onstart = () => {
            lipsyncIntervalRef.current = setInterval(() => {
                if (headRef.current) {
                    const value = visemeSequence[visemeIndex % visemeSequence.length];
                    try {
                        if (typeof headRef.current.setMorphTarget === 'function') {
                            headRef.current.setMorphTarget('mouthOpen', value);
                            headRef.current.setMorphTarget('viseme_aa', value * 0.8);
                            headRef.current.setMorphTarget('viseme_O', value * 0.5);
                        } else if (typeof headRef.current.speakMarker === 'function') {
                            headRef.current.speakMarker(value);
                        }
                    } catch (e) { /* silently ignore morph errors */ }
                    visemeIndex++;
                }
            }, 80);
        };

        utterance.onend = () => {
            if (lipsyncIntervalRef.current) {
                clearInterval(lipsyncIntervalRef.current);
                lipsyncIntervalRef.current = null;
            }
            try {
                if (headRef.current && typeof headRef.current.setMorphTarget === 'function') {
                    headRef.current.setMorphTarget('mouthOpen', 0);
                    headRef.current.setMorphTarget('viseme_aa', 0);
                    headRef.current.setMorphTarget('viseme_O', 0);
                }
            } catch (e) { /* ignore */ }
            setIsSpeaking(false);
        };

        utterance.onerror = (e) => {
            console.error('SpeechSynthesis error:', e);
            if (lipsyncIntervalRef.current) {
                clearInterval(lipsyncIntervalRef.current);
                lipsyncIntervalRef.current = null;
            }
            setIsSpeaking(false);
        };

        window.speechSynthesis.speak(utterance);

        return () => {
            window.speechSynthesis.cancel();
            if (lipsyncIntervalRef.current) {
                clearInterval(lipsyncIntervalRef.current);
                lipsyncIntervalRef.current = null;
            }
        };
    }, [textToSpeak, scriptsLoaded]);

    // Handle audio from WebSocket
    const handleAudioReceived = useCallback(
        async (
            base64Audio: string,
            timingData?: any,
            sampleRate = 24000,
            method = 'unknown'
        ) => {
            console.log('🎵 TALKINGHEAD handleAudioReceived CALLED!', {
                audioLength: base64Audio.length,
                timingData,
                sampleRate,
                method
            });

            try {
                await initAudioContext();

                const arrayBuffer = base64ToArrayBuffer(base64Audio);
                const int16Array = new Int16Array(arrayBuffer);
                const float32Array = int16ArrayToFloat32(int16Array);

                const audioBuffer = audioContextRef.current!.createBuffer(
                    1,
                    float32Array.length,
                    sampleRate
                );
                audioBuffer.copyToChannel(float32Array, 0);

                audioQueueRef.current.push({
                    buffer: audioBuffer,
                    timingData: timingData,
                    duration: audioBuffer.duration,
                    method: method
                });

                if (!isPlayingAudioRef.current) {
                    console.log('Starting audio playback...');
                    playNextAudio();
                }

                const timingInfo = timingData
                    ? ` with ${timingData.words?.length || 0} word timings`
                    : ' (no timing)';
                console.log(
                    `✅ Audio queued successfully: ${audioBuffer.duration.toFixed(2)}s${timingInfo} [${method}]`
                );
            } catch (error) {
                console.error(
                    '❌ Error processing audio in handleAudioReceived:',
                    error
                );
            }
        },
        [initAudioContext, base64ToArrayBuffer, int16ArrayToFloat32, playNextAudio]
    );

    // Handle interrupt from server
    const handleInterrupt = useCallback(() => {
        audioQueueRef.current = [];
        isPlayingAudioRef.current = false;
        setIsSpeaking(false);
        console.log('Audio interrupted and cleared');
    }, []);

    // Register WebSocket callbacks
    useEffect(() => {
        onAudioReceived(handleAudioReceived);
        onInterrupt(handleInterrupt);
        onError((error) => showStatus(`WebSocket error: ${error}`, 'error'));
        onStatusChange((status) => {
            if (status === 'connected')
                showStatus('Connected to voice assistant', 'success');
            if (status === 'disconnected')
                showStatus('Disconnected from server', 'info');
        });
    }, [
        onAudioReceived,
        onInterrupt,
        onError,
        onStatusChange,
        handleAudioReceived,
        handleInterrupt
    ]);

    // Listen for TalkingHead library to load
    useEffect(() => {
        const handleTalkingHeadLoaded = () => {
            setScriptsLoaded(true);
        };

        const handleTalkingHeadError = () => {
            showStatus('Failed to load TalkingHead library', 'error');
        };

        if ((window as any).TalkingHead) {
            setScriptsLoaded(true);
            return;
        }

        window.addEventListener('talkinghead-loaded', handleTalkingHeadLoaded);
        window.addEventListener('talkinghead-error', handleTalkingHeadError);

        return () => {
            window.removeEventListener('talkinghead-loaded', handleTalkingHeadLoaded);
            window.removeEventListener('talkinghead-error', handleTalkingHeadError);
        };
    }, []);

    // Initialize TalkingHead
    useEffect(() => {
        if (!scriptsLoaded || !avatarRef.current) return;

        const initTalkingHead = async () => {
            try {
                setIsLoading(true);
                showStatus('Initializing avatar...', 'info');

                const TalkingHead = (window as any).TalkingHead;
                if (!TalkingHead) {
                    throw new Error('TalkingHead library not loaded');
                }

                headRef.current = new TalkingHead(avatarRef.current, {
                    ttsEndpoint: 'https://texttospeech.googleapis.com/v1/text:synthesize',
                    jwtGet: () => Promise.resolve('dummy-jwt-token'),
                    lipsyncModules: ['en'],
                    lipsyncLang: 'en',
                    modelFPS: 30,
                    cameraView: 'upper',
                    cameraDistance: 1.2,
                    avatarMute: false,
                    avatarMood: selectedMood,
                    backgroundColor: 0x18181b
                });

                await loadAvatar(selectedAvatar);
                setIsLoading(false);
                showStatus('Avatar ready!', 'success');

                connect();
            } catch (error: any) {
                setIsLoading(false);
                showStatus(`Failed to initialize: ${error.message}`, 'error');
            }
        };

        initTalkingHead();

        return () => {
            if (headRef.current) {
                try {
                    headRef.current.stop();
                } catch (error) {
                    console.error('Cleanup error:', error);
                }
            }
        };
    }, [scriptsLoaded, connect]);

    const loadAvatar = async (gender: string = 'F') => {
        const avatarUrls = {
            F: 'https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.glb?morphTargets=ARKit,Oculus+Visemes,mouthOpen,mouthSmile,eyesClosed,eyesLookUp,eyesLookDown&textureSizeLimit=1024&textureFormat=png',
            M: 'https://models.readyplayer.me/638df5d0d72bffc6fa179441.glb'
        };

        try {
            await headRef.current?.showAvatar({
                url: avatarUrls[gender as keyof typeof avatarUrls],
                body: gender,
                avatarMood: selectedMood,
                lipsyncLang: 'en'
            });
        } catch (error: any) {
            showStatus(`Failed to load avatar: ${error.message}`, 'error');
        }
    };



    return (
        <div className={`w-full h-full relative overflow-hidden bg-transparent ${className}`}>
            {/* Avatar Display */}
            <div className="absolute inset-0 bg-transparent pointer-events-none">
                <div ref={avatarRef} className="h-full w-full pointer-events-auto" />

                {/* Loading Overlay */}
                {(isLoading || !scriptsLoaded) && (
                    <div className="bg-opacity-90 absolute inset-0 flex items-center justify-center bg-zinc-950/80 z-50">
                        <div className="text-center">
                            <Loader2 className="text-white mx-auto mb-4 h-12 w-12 animate-spin" />
                            <p className="text-white/70 font-medium">
                                {!scriptsLoaded
                                    ? 'Loading AI Systems...'
                                    : 'Initializing Avatar...'}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TalkingHead;
