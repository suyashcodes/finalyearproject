'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export function useSpeechRecognition() {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [interimTranscript, setInterimTranscript] = useState('');
    const [finalTranscript, setFinalTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [audioLevel, setAudioLevel] = useState(0);
    const [recognition, setRecognition] = useState<any>(null);
    
    const recognitionRef = useRef<any>(null);
    const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const microphoneRef = useRef<MediaStream | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    // Audio level detection
    const startAudioAnalysis = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const audioContext = new AudioContextClass();
            const analyser = audioContext.createAnalyser();
            const microphone = audioContext.createMediaStreamSource(stream);
            
            analyser.fftSize = 256;
            microphone.connect(analyser);

            audioContextRef.current = audioContext;
            analyserRef.current = analyser;
            microphoneRef.current = stream;

            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const detectLevel = () => {
                if (!analyserRef.current) return;
                analyserRef.current.getByteFrequencyData(dataArray);
                const average = dataArray.reduce((a, b) => a + b) / bufferLength;
                setAudioLevel(Math.min(100, (average / 128) * 100));
                animationFrameRef.current = requestAnimationFrame(detectLevel);
            };

            detectLevel();
        } catch (err) {
            console.error('Error accessing microphone for analysis:', err);
        }
    }, []);

    const stopAudioAnalysis = useCallback(() => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close().catch(err => console.warn('AudioContext close error:', err));
            audioContextRef.current = null;
        }
        if (microphoneRef.current) {
            microphoneRef.current.getTracks().forEach(track => track.stop());
            microphoneRef.current = null;
        }
        analyserRef.current = null;
        setAudioLevel(0);
    }, []);

    // Initialize Speech Recognition
    useEffect(() => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

        if (SpeechRecognition) {
            const recognitionInstance = new SpeechRecognition();
            recognitionInstance.continuous = true; // Keep listening
            recognitionInstance.interimResults = true; // Show real-time results
            recognitionInstance.lang = 'en-US';
            recognitionInstance.maxAlternatives = 1;

            recognitionInstance.onstart = () => {
                console.log('Speech recognition started');
                setIsListening(true);
                setError(null);
            };

            recognitionInstance.onresult = (event: any) => {
                let interim = '';
                let final = '';

                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const speechText = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        final += speechText + ' ';
                    } else {
                        interim += speechText;
                    }
                }

                setInterimTranscript(interim);
                if (final) {
                    setFinalTranscript(prev => prev + final);
                    setTranscript(prev => prev + final);
                }
            };

            recognitionInstance.onerror = (event: any) => {
                console.error('Speech recognition error:', event.error);

                // Handle specific errors
                if (event.error === 'not-allowed') {
                    setError('Microphone access denied. Please allow microphone access.');
                    setIsListening(false);
                } else if (event.error === 'audio-capture') {
                    setError('No microphone found. Please connect a microphone.');
                    setIsListening(false);
                } else if (event.error === 'no-speech') {
                    // Auto-restart on no speech
                    console.log('No speech detected, will auto-restart...');
                } else if (event.error === 'aborted') {
                    console.log('Speech recognition aborted');
                } else {
                    setError(`Recognition error: ${event.error}`);
                }
            };

            recognitionInstance.onend = () => {
                console.log('Speech recognition ended');
                
                // Auto-restart if still supposed to be listening
                if (recognitionRef.current?.shouldBeListening) {
                    console.log('Auto-restarting recognition...');
                    restartTimeoutRef.current = setTimeout(() => {
                        try {
                            recognitionInstance.start();
                        } catch (e) {
                            console.error('Failed to restart:', e);
                            setIsListening(false);
                        }
                    }, 100);
                } else {
                    setIsListening(false);
                }
            };

            recognitionRef.current = recognitionInstance;
            setRecognition(recognitionInstance);
        } else {
            setError('Speech Recognition not supported. Please use Chrome, Edge, or Safari.');
        }

        return () => {
            if (restartTimeoutRef.current) {
                clearTimeout(restartTimeoutRef.current);
            }
            stopAudioAnalysis();
        };
    }, [stopAudioAnalysis]);

    const startListening = useCallback(() => {
        if (recognitionRef.current && !isListening) {
            setTranscript('');
            setInterimTranscript('');
            setFinalTranscript('');
            setError(null);
            recognitionRef.current.shouldBeListening = true;

            try {
                recognitionRef.current.start();
                startAudioAnalysis();
            } catch (e: any) {
                if (e.name === 'InvalidStateError') {
                    // Already running, just continue
                    console.log('Recognition already started');
                } else {
                    console.error("Failed to start recognition:", e);
                    setError('Failed to start listening. Please try again.');
                }
            }
        }
    }, [isListening, startAudioAnalysis]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.shouldBeListening = false;
            if (restartTimeoutRef.current) {
                clearTimeout(restartTimeoutRef.current);
            }
            try {
                recognitionRef.current.stop();
            } catch (e) {
                console.error("Failed to stop recognition:", e);
            }
            stopAudioAnalysis();
        }
    }, [stopAudioAnalysis]);

    const resetTranscript = useCallback(() => {
        setTranscript('');
        setInterimTranscript('');
        setFinalTranscript('');
    }, []);

    return { 
        isListening, 
        transcript, 
        interimTranscript,
        finalTranscript,
        startListening, 
        stopListening,
        resetTranscript,
        error, 
        hasRecognition: !!recognition,
        audioLevel 
    };
}
