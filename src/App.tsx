/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Star, 
  Heart, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Trophy, 
  GraduationCap,
  Cloud,
  Sun,
  Moon,
  Rocket,
  Download,
  Palette,
  Printer,
  Loader2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { GoogleGenAI } from "@google/genai";

// Types
interface Question {
  id: number;
  text: string;
  options: string[];
  correctAnswer: number;
  icon: React.ReactNode;
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    text: "Qual é a cor do céu em um dia ensolarado?",
    options: ["Verde", "Azul", "Rosa", "Amarelo"],
    correctAnswer: 1,
    icon: <Sun className="w-12 h-12 text-yellow-400" />
  },
  {
    id: 2,
    text: "Quantas patas tem um gatinho fofo?",
    options: ["2", "6", "4", "8"],
    correctAnswer: 2,
    icon: <Heart className="w-12 h-12 text-pink-400" />
  },
  {
    id: 3,
    text: "O que as abelhas produzem?",
    options: ["Leite", "Mel", "Suco", "Chocolate"],
    correctAnswer: 1,
    icon: <Sparkles className="w-12 h-12 text-amber-400" />
  },
  {
    id: 4,
    text: "Qual planeta é conhecido como o Planeta Vermelho?",
    options: ["Terra", "Júpiter", "Marte", "Vênus"],
    correctAnswer: 2,
    icon: <Rocket className="w-12 h-12 text-orange-500" />
  }
];

export default function App() {
  const [step, setStep] = useState<'welcome' | 'puzzle' | 'coloring' | 'matching' | 'congrats' | 'quiz' | 'result'>('welcome');
  const [studentName, setStudentName] = useState('');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [partsColors, setPartsColors] = useState<{ [key: string]: string }>({
    screen: '#ffffff',
    frame: '#ffffff',
    keyboard: '#ffffff',
    mouse: '#ffffff',
    base: '#ffffff',
    webcam: '#ffffff',
    buttons: '#ffffff',
    keys: '#ffffff',
    wheel: '#ffffff'
  });
  const [mazePath, setMazePath] = useState<string[]>(['0-0']);
  const [isMazeCorrect, setIsMazeCorrect] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const downloadPuzzle = async () => {
    const element = document.getElementById('puzzle-board-container');
    if (!element) return;
    
    setIsGenerating(true);
    try {
      const imgData = await toPng(element, {
        quality: 1.0,
        pixelRatio: 3,
        backgroundColor: '#ffffff',
      });
      
      const link = document.createElement('a');
      link.download = `Quebra_Cabeca_${studentName || 'Explorador'}.png`;
      link.href = imgData;
      link.click();
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err) {
      console.error('Erro ao baixar quebra-cabeça:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // AI Generated Images
  const [puzzleImage, setPuzzleImage] = useState<string | null>(null);
  const [coloringImage, setColoringImage] = useState<string | null>(null);
  const [mazeImage, setMazeImage] = useState<string | null>(null);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);

  const generateAppImages = async () => {
    setIsGeneratingImages(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const model = "gemini-2.5-flash-image";

      const prompts = [
        {
          name: 'puzzle',
          prompt: "The word 'WIT' written in giant, colorful, 3D block letters. High contrast, vibrant colors, child-friendly 3D render style. The letters should fill the entire frame, centered on a clean background."
        },
        {
          name: 'dotted',
          prompt: "A friendly computer (monitor and keyboard) made only with black dotted lines for children to trace. Simple, clean, black and white line art. High contrast, white background."
        },
        {
          name: 'maze',
          prompt: "A colorful and fun maze for kids. The background has space stars and planets. The path is clear and wide. Simple, vibrant, child-friendly illustration."
        }
      ];

      const results = await Promise.all(prompts.map(async (p) => {
        try {
          const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [{ text: p.prompt }] },
            config: { imageConfig: { aspectRatio: "1:1" } }
          });
          
          for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
              return { name: p.name, url: `data:image/png;base64,${part.inlineData.data}` };
            }
          }
        } catch (e) {
          console.error(`Error generating ${p.name}:`, e);
        }
        return { name: p.name, url: null };
      }));

      results.forEach(res => {
        if (res.name === 'puzzle' && res.url) setPuzzleImage(res.url);
        if (res.name === 'dotted' && res.url) setColoringImage(res.url);
        if (res.name === 'maze' && res.url) setMazeImage(res.url);
      });
    } catch (error) {
      console.error("Error generating images:", error);
    } finally {
      setIsGeneratingImages(false);
    }
  };

  const downloadPDF = async () => {
    const element = document.getElementById('certificate-report');
    if (!element) {
      alert('Erro: Certificado não encontrado no sistema.');
      return;
    }
    
    setIsGenerating(true);
    
    try {
      // Garantir que a página está no topo e o elemento está visível
      window.scrollTo(0, 0);
      
      // Pequena pausa para garantir que as animações iniciais terminaram
      await new Promise(resolve => setTimeout(resolve, 800));

      // Tentar capturar usando html2canvas que é mais robusto para layouts complexos
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true,
        removeContainer: true, // Ajuda a evitar o erro de clone
        onclone: (clonedDoc) => {
          const clonedElement = clonedDoc.getElementById('certificate-report');
          if (clonedElement) {
            clonedElement.style.boxShadow = 'none';
            clonedElement.style.transform = 'none';
            clonedElement.style.visibility = 'visible';
            clonedElement.style.display = 'block';
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      
      if (!imgData || imgData === 'data:,') {
        throw new Error('Falha ao capturar a imagem do certificado.');
      }

      generatePDF(imgData);

    } catch (err) {
      console.error('Erro detalhado PDF:', err);
      alert('Ocorreu um erro ao gerar o certificado em PDF. Vamos tentar a impressão direta do navegador.');
      window.print();
    } finally {
      setIsGenerating(false);
    }
  };

  const generatePDF = (imgData: string) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    const imgProps = pdf.getImageProperties(imgData);
    const ratio = Math.min(pdfWidth / imgProps.width, pdfHeight / imgProps.height);
    const width = imgProps.width * ratio;
    const height = imgProps.height * ratio;
    
    pdf.addImage(imgData, 'PNG', (pdfWidth - width) / 2, (pdfHeight - height) / 2, width, height);
    
    const safeName = (studentName || 'Explorador').trim().replace(/[^\w\s]/gi, '').replace(/\s+/g, '_');
    const fileName = `Certificado_${safeName}.pdf`;

    pdf.save(fileName);

    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  const handlePrint = () => {
    window.print();
  };
  
  // Puzzle State
  const WIT_IMAGE_URL = puzzleImage || `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(`
<svg width="300" height="300" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
  <rect width="300" height="300" fill="#10b981" rx="30"/>
  <text x="50%" y="50%" font-family="sans-serif" font-size="120" fill="white" text-anchor="middle" dominant-baseline="middle" font-weight="900">WIT</text>
</svg>
`)))}`;

  const [board, setBoard] = useState<(number | null)[]>(Array(4).fill(null));
  const [tray, setTray] = useState<number[]>([]);
  const [draggedPiece, setDraggedPiece] = useState<number | null>(null);

  useEffect(() => {
    if (step === 'puzzle') {
      const initial = [0, 1, 2, 3];
      setTray([...initial].sort(() => Math.random() - 0.5));
      setBoard(Array(4).fill(null));
    }
  }, [step]);

  const handleStartQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim()) {
      await generateAppImages();
      setStep('puzzle');
    }
  };

  const handlePlacePiece = (pieceId: number, slotIndex: number) => {
    const newBoard = [...board];
    const newTray = [...tray];
    
    // Find where the piece was before
    const oldSlotIndex = newBoard.indexOf(pieceId);
    const inTrayIndex = newTray.indexOf(pieceId);

    // If it was in another slot, clear that slot
    if (oldSlotIndex !== -1) {
      newBoard[oldSlotIndex] = null;
    }
    
    // If it was in the tray, remove it from there
    if (inTrayIndex !== -1) {
      newTray.splice(inTrayIndex, 1);
    }

    // If the target slot already has a piece, put it back in the tray
    const pieceAlreadyInSlot = newBoard[slotIndex];
    if (pieceAlreadyInSlot !== null) {
      newTray.push(pieceAlreadyInSlot);
    }
    
    // Place the piece in the new slot
    newBoard[slotIndex] = pieceId;
    
    setBoard(newBoard);
    setTray(newTray);
    setDraggedPiece(null);

    // Check if finished (all slots filled)
    const isFull = newBoard.every(val => val !== null);
    if (isFull) {
      const isSolved = newBoard.every((val, idx) => val === idx);
      setTimeout(() => {
        if (isSolved) {
          confetti({
            particleCount: 200,
            spread: 90,
            origin: { y: 0.5 },
            colors: ['#10b981', '#34d399', '#6ee7b7', '#fbbf24']
          });
        }
        setStep('coloring');
      }, 800);
    }
  };

  const handleReturnToTray = (pieceId: number, fromSlotIndex: number) => {
    const newBoard = [...board];
    newBoard[fromSlotIndex] = null;
    setBoard(newBoard);
    setTray([...tray, pieceId]);
  };

  const handleAnswer = (optionIndex: number) => {
    const isCorrect = optionIndex === QUESTIONS[currentQuestionIndex].correctAnswer;
    if (isCorrect) setScore(prev => prev + 1);
    
    setAnswers([...answers, optionIndex]);

    if (currentQuestionIndex < QUESTIONS.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setStep('result');
      triggerConfetti();
    }
  };

  const triggerConfetti = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  const resetQuiz = () => {
    setStep('welcome');
    setStudentName('');
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswers([]);
    setBoard(Array(4).fill(null));
    setTray([]);
    setDraggedPiece(null);
    setPartsColors({
      screen: '#ffffff',
      frame: '#ffffff',
      keyboard: '#ffffff',
      mouse: '#ffffff',
      base: '#ffffff',
      webcam: '#ffffff',
      buttons: '#ffffff',
      keys: '#ffffff',
      wheel: '#ffffff'
    });
    setMazePath(['0-0']);
    setIsMazeCorrect(false);
  };

  // Coloring Book Component (Click-to-fill)
  const ColoringBook = () => {
    const [selectedColor, setSelectedColor] = useState('#10b981');

    const handlePartClick = (part: string) => {
      setPartsColors(prev => ({ ...prev, [part]: selectedColor }));
    };

    const resetColors = () => {
      setPartsColors({
        screen: '#ffffff',
        frame: '#ffffff',
        keyboard: '#ffffff',
        mouse: '#ffffff',
        base: '#ffffff',
        webcam: '#ffffff',
        buttons: '#ffffff',
        keys: '#ffffff',
        wheel: '#ffffff'
      });
    };

    return (
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
        <div className="flex flex-wrap justify-center gap-3 mb-4">
          {['#10b981', '#3b82f6', '#ef4444', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#000000'].map(c => (
            <motion.button
              key={c}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => setSelectedColor(c)}
              className={`w-12 h-12 rounded-full border-4 shadow-lg transition-all ${selectedColor === c ? 'border-white ring-4 ring-blue-400 scale-110' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
            />
          ))}
          <button 
            onClick={resetColors}
            className="bg-slate-100 px-6 py-2 rounded-2xl font-black text-slate-600 hover:bg-slate-200 transition-colors shadow-md border-2 border-slate-200"
          >
            Limpar 🧹
          </button>
        </div>

        <div className="relative bg-white p-8 rounded-[3rem] shadow-2xl border-8 border-blue-50 w-full aspect-[4/3] flex items-center justify-center overflow-hidden">
          {coloringImage && (
            <div className="absolute inset-0 opacity-10 pointer-events-none">
              <img src={coloringImage} alt="guide" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>
          )}
          <svg viewBox="0 0 240 180" className="w-full h-full drop-shadow-2xl relative z-10">
            {/* Monitor Frame */}
            <rect 
              x="30" y="20" width="140" height="100" rx="12" 
              fill={partsColors.frame} stroke="#1e293b" strokeWidth="4"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('frame')}
            />
            {/* Screen */}
            <rect 
              x="42" y="32" width="116" height="76" rx="6" 
              fill={partsColors.screen} stroke="#1e293b" strokeWidth="2"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('screen')}
            />
            {/* Webcam */}
            <circle 
              cx="100" cy="26" r="4" 
              fill={partsColors.webcam} stroke="#1e293b" strokeWidth="2"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('webcam')}
            />
            {/* Monitor Buttons */}
            <rect x="145" y="110" width="6" height="4" rx="1" fill={partsColors.buttons} stroke="#1e293b" strokeWidth="1" className="cursor-pointer" onClick={() => handlePartClick('buttons')} />
            <rect x="155" y="110" width="6" height="4" rx="1" fill={partsColors.buttons} stroke="#1e293b" strokeWidth="1" className="cursor-pointer" onClick={() => handlePartClick('buttons')} />
            
            {/* Monitor Stand */}
            <path 
              d="M85 120 L115 120 L125 145 L75 145 Z" 
              fill={partsColors.base} stroke="#1e293b" strokeWidth="4"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('base')}
            />
            
            {/* Keyboard */}
            <rect 
              x="30" y="150" width="130" height="25" rx="6" 
              fill={partsColors.keyboard} stroke="#1e293b" strokeWidth="4"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('keyboard')}
            />
            {/* Keyboard Keys (simplified) */}
            <rect x="40" y="156" width="10" height="6" rx="1" fill={partsColors.keys} stroke="#1e293b" strokeWidth="1" className="cursor-pointer" onClick={() => handlePartClick('keys')} />
            <rect x="55" y="156" width="10" height="6" rx="1" fill={partsColors.keys} stroke="#1e293b" strokeWidth="1" className="cursor-pointer" onClick={() => handlePartClick('keys')} />
            <rect x="70" y="156" width="10" height="6" rx="1" fill={partsColors.keys} stroke="#1e293b" strokeWidth="1" className="cursor-pointer" onClick={() => handlePartClick('keys')} />
            <rect x="85" y="156" width="40" height="6" rx="1" fill={partsColors.keys} stroke="#1e293b" strokeWidth="1" className="cursor-pointer" onClick={() => handlePartClick('keys')} />
            
            {/* Mouse */}
            <rect 
              x="175" y="155" width="25" height="20" rx="10" 
              fill={partsColors.mouse} stroke="#1e293b" strokeWidth="4"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('mouse')}
            />
            {/* Mouse Wheel */}
            <rect 
              x="184" y="155" width="7" height="8" rx="2" 
              fill={partsColors.wheel} stroke="#1e293b" strokeWidth="1"
              className="cursor-pointer hover:opacity-90 transition-colors"
              onClick={() => handlePartClick('wheel')}
            />
            
            {/* Cartoon Face on Screen */}
            <circle cx="85" cy="65" r="6" fill="#1e293b" />
            <circle cx="115" cy="65" r="6" fill="#1e293b" />
            <path d="M85 85 Q100 100 115 85" fill="none" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
            
            {/* Power Light */}
            <circle cx="165" cy="112" r="2" fill="#ef4444" className="animate-pulse" />
          </svg>
        </div>
      </div>
    );
  };

  // Certificate Report Component
  const CertificateReport = ({ showQuiz = false }: { showQuiz?: boolean }) => (
    <div 
      id="certificate-report"
      className="bg-white p-10 rounded-[2.5rem] shadow-2xl border-[12px] border-purple-50 w-full max-w-5xl text-left relative overflow-hidden mx-auto certificate-view"
    >
      <div className="relative z-10">
        <div className="flex justify-between items-center mb-8 border-b-4 border-purple-100 pb-6">
          <div>
            <h2 className="text-5xl font-black text-slate-800 mb-2 tracking-tighter">Relatório de Aventura</h2>
            <p className="text-purple-500 font-bold text-2xl uppercase tracking-widest flex items-center gap-2">
              Missão Cumprida! <Rocket className="w-6 h-6 animate-bounce" />
            </p>
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-pink-500 text-white p-5 rounded-3xl shadow-xl transform rotate-3">
            <GraduationCap className="w-12 h-12" />
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-slate-50 p-6 rounded-3xl border-4 border-slate-100 flex justify-between items-center shadow-inner">
            <div>
              <p className="text-slate-400 font-black uppercase text-xs mb-1 tracking-widest">Explorador(a) Estelar</p>
              <p className="text-4xl font-black text-slate-800 tracking-tight">{studentName || 'Explorador'}</p>
            </div>
            {showQuiz && (
              <div className="text-right bg-white px-6 py-3 rounded-2xl shadow-sm border-2 border-pink-100">
                <p className="text-slate-400 font-black uppercase text-xs mb-1 tracking-widest">Desempenho Quiz</p>
                <p className="text-4xl font-black text-pink-500">{score} <span className="text-xl text-slate-300">/ {QUESTIONS.length}</span></p>
              </div>
            )}
          </div>

          {/* Visual Gallery of Work */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Puzzle Result */}
            <div className="bg-white p-5 rounded-3xl border-4 border-emerald-50 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-emerald-100 p-2 rounded-xl">
                  <Star className="w-5 h-5 text-emerald-500 fill-emerald-500" />
                </div>
                <span className="font-black text-slate-700 text-sm uppercase tracking-tighter">Montagem WIT</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-2xl border-2 border-slate-100 aspect-square flex items-center justify-center overflow-hidden">
                <div className="grid grid-cols-2 gap-1 w-full h-full">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="relative overflow-hidden rounded-lg border border-slate-200">
                      <img 
                        src={WIT_IMAGE_URL} 
                        alt="puzzle"
                        className="absolute w-[200%] h-[200%]"
                        style={{
                          left: `${-(i % 2) * 100}%`,
                          top: `${-Math.floor(i / 2) * 100}%`
                        }}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Coloring Result */}
            <div className="bg-white p-5 rounded-3xl border-4 border-blue-50 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-blue-100 p-2 rounded-xl">
                  <Palette className="w-5 h-5 text-blue-500 fill-blue-500" />
                </div>
                <span className="font-black text-slate-700 text-sm uppercase tracking-tighter">Pintura Digital</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-2xl border-2 border-slate-100 aspect-square flex items-center justify-center">
                <svg viewBox="0 0 240 180" className="w-full h-full drop-shadow-sm">
                  <rect x="30" y="20" width="140" height="100" rx="12" fill={partsColors.frame} stroke="#1e293b" strokeWidth="4" />
                  <rect x="42" y="32" width="116" height="76" rx="6" fill={partsColors.screen} stroke="#1e293b" strokeWidth="2" />
                  <circle cx="100" cy="26" r="4" fill={partsColors.webcam} stroke="#1e293b" strokeWidth="2" />
                  <path d="M85 120 L115 120 L125 145 L75 145 Z" fill={partsColors.base} stroke="#1e293b" strokeWidth="4" />
                  <rect x="30" y="150" width="130" height="25" rx="6" fill={partsColors.keyboard} stroke="#1e293b" strokeWidth="4" />
                  <rect x="175" y="155" width="25" height="20" rx="10" fill={partsColors.mouse} stroke="#1e293b" strokeWidth="4" />
                  <circle cx="85" cy="65" r="6" fill="#1e293b" />
                  <circle cx="115" cy="65" r="6" fill="#1e293b" />
                  <path d="M85 85 Q100 100 115 85" fill="none" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Maze Result */}
            <div className="bg-white p-5 rounded-3xl border-4 border-purple-50 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-purple-100 p-2 rounded-xl">
                  <Rocket className="w-5 h-5 text-purple-500 fill-purple-500" />
                </div>
                <span className="font-black text-slate-700 text-sm uppercase tracking-tighter">Labirinto Lógico</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-2xl border-2 border-slate-100 aspect-square flex items-center justify-center relative overflow-hidden">
                <div className="grid grid-cols-15 gap-0.5 w-full h-full">
                  {Array.from({ length: 225 }).map((_, i) => {
                    const r = Math.floor(i / 15);
                    const c = i % 15;
                    const id = `${r}-${c}`;
                    const isPath = mazePath.includes(id);
                    return (
                      <div 
                        key={id} 
                        className={`w-full h-full rounded-[1px] ${isPath ? 'bg-emerald-400' : 'bg-slate-200/50'}`}
                      />
                    );
                  })}
                </div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-[8px] font-black text-emerald-700 bg-white/90 px-2 py-0.5 rounded-full shadow-sm border border-emerald-100">
                    CONCLUÍDO!
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t-4 border-dashed border-slate-100 flex justify-between items-end">
            <div className="space-y-2">
              <p className="text-slate-400 font-bold italic text-sm flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                Data da Conquista: {new Date().toLocaleDateString('pt-BR')}
              </p>
              <div className="flex items-center gap-3">
                <div className="bg-purple-600 text-white px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest shadow-lg">
                  Escola WIT
                </div>
                <div className="bg-pink-500 text-white px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest shadow-lg">
                  Explorador Nível 1
                </div>
              </div>
            </div>
            <div className="flex -space-x-4">
              <div className="w-16 h-16 bg-yellow-100 rounded-full border-4 border-white flex items-center justify-center shadow-lg z-30">
                <Trophy className="w-8 h-8 text-yellow-500" />
              </div>
              <div className="w-16 h-16 bg-pink-100 rounded-full border-4 border-white flex items-center justify-center shadow-lg z-20">
                <Heart className="w-8 h-8 text-pink-500 fill-pink-500" />
              </div>
              <div className="w-16 h-16 bg-blue-100 rounded-full border-4 border-white flex items-center justify-center shadow-lg z-10">
                <Sparkles className="w-8 h-8 text-blue-500 fill-blue-500" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Congrats Screen Component
  const CongratsScreen = () => {
    return (
      <div className="w-full flex flex-col items-center gap-8">
        <div className="text-center space-y-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
            className="inline-block bg-yellow-400 p-6 rounded-full shadow-2xl mb-4"
          >
            <Trophy className="w-20 h-20 text-white" />
          </motion.div>
          <h1 className="text-6xl font-black text-purple-600 tracking-tighter">
            PARABÉNS, {studentName.toUpperCase()}! 🏆
          </h1>
          <p className="text-2xl text-slate-600 font-bold italic">
            Você completou todos os desafios com maestria!
          </p>
        </div>

        <CertificateReport />

        <div className="flex flex-col gap-6 w-full max-w-md no-print">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={downloadPDF}
            disabled={isGenerating}
            className={`w-full bg-blue-500 hover:bg-blue-600 text-white font-black py-6 rounded-[2rem] shadow-xl flex items-center justify-center gap-4 text-2xl transition-all border-b-8 border-blue-700 ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isGenerating ? 'GERANDO...' : 'IMPRIMIR CERTIFICADO'}
            <Printer className="w-8 h-8" />
          </motion.button>
        </div>
      </div>
    );
  };

  // Maze Game Component
  const MazeGame = () => {
    const [isDrawing, setIsDrawing] = useState(false);
    const [showError, setShowError] = useState(false);
    const [collectedStars, setCollectedStars] = useState<string[]>([]);

    const GRID_SIZE = 15;
    const START = '0-0';
    const END = '14-14';

    // 0 = path, 1 = wall, 2 = star
    const mazeLayout = [
      [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
      [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]
    ];

    const handleCellAction = (r: number, c: number) => {
      if (isMazeCorrect) return;
      const id = `${r}-${c}`;
      
      if (mazeLayout[r][c] === 1) {
        if (isDrawing) {
          setShowError(true);
          setTimeout(() => setShowError(false), 1000);
        }
        return;
      }

      const lastId = mazePath[mazePath.length - 1];
      const [lr, lc] = lastId.split('-').map(Number);
      
      const isAdjacent = (Math.abs(r - lr) === 1 && c === lc) || (Math.abs(c - lc) === 1 && r === lr);
      
      if (isAdjacent && !mazePath.includes(id)) {
        const newPath = [...mazePath, id];
        setMazePath(newPath);

        if (mazeLayout[r][c] === 2 && !collectedStars.includes(id)) {
          setCollectedStars([...collectedStars, id]);
          confetti({
            particleCount: 20,
            spread: 40,
            origin: { x: c / GRID_SIZE, y: r / GRID_SIZE },
            colors: ['#fbbf24']
          });
        }
        
        if (id === END) {
          if (collectedStars.length < 3) {
            setShowError(true);
            setTimeout(() => setShowError(false), 1000);
            return;
          }
          setIsMazeCorrect(true);
          setIsDrawing(false);
          confetti({
            particleCount: 250,
            spread: 100,
            origin: { y: 0.6 }
          });
        }
      } else if (mazePath.includes(id) && id !== START) {
        const idx = mazePath.indexOf(id);
        if (idx < mazePath.length - 1) {
          setMazePath(mazePath.slice(0, idx + 1));
        }
      }
    };

    const resetMaze = () => {
      setMazePath(['0-0']);
      setIsMazeCorrect(false);
      setIsDrawing(false);
      setShowError(false);
      setCollectedStars([]);
    };

    return (
      <div className="w-full max-w-5xl flex flex-col items-center select-none">
        <div className="inline-block bg-purple-500 text-white px-12 py-4 rounded-full text-3xl font-black mb-6 shadow-lg transform -rotate-1">
          SUPER LABIRINTO! 🌀✨
        </div>
        
        <div className="flex gap-8 mb-6">
          <div className="bg-white px-6 py-2 rounded-2xl shadow-md border-2 border-purple-100 flex items-center gap-2">
            <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
            <span className="font-black text-purple-800 text-xl">Estrelas: {collectedStars.length} / 3</span>
          </div>
          <h2 className="text-2xl font-black text-purple-800 flex items-center gap-2">
            Arraste o caminho! 🎬 ➔ ⭐ ➔ 💻
          </h2>
        </div>

        <div 
          className="bg-white p-4 rounded-[3rem] shadow-2xl border-[15px] border-purple-100 relative overflow-hidden"
          onMouseLeave={() => setIsDrawing(false)}
          onMouseUp={() => setIsDrawing(false)}
          onTouchEnd={() => setIsDrawing(false)}
        >
          {mazeImage && (
            <div className="absolute inset-4 opacity-20 pointer-events-none">
              <img src={mazeImage} alt="maze background" className="w-full h-full object-cover rounded-2xl" referrerPolicy="no-referrer" />
            </div>
          )}
          <div 
            className="grid gap-1 relative z-10" 
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              width: '600px',
              height: '600px'
            }}
          >
            {mazeLayout.map((row, r) => 
              row.map((cell, c) => {
                const id = `${r}-${c}`;
                const isPath = mazePath.includes(id);
                const isStart = id === START;
                const isEnd = id === END;
                const isWall = cell === 1;
                const isStar = cell === 2;
                const isCollected = collectedStars.includes(id);

                return (
                  <motion.div
                    key={id}
                    onMouseDown={() => {
                      setIsDrawing(true);
                      handleCellAction(r, c);
                    }}
                    onMouseEnter={() => {
                      if (isDrawing) handleCellAction(r, c);
                    }}
                    onTouchMove={(e) => {
                      const touch = e.touches[0];
                      const element = document.elementFromPoint(touch.clientX, touch.clientY);
                      if (element && element.getAttribute('data-id')) {
                        const [tr, tc] = element.getAttribute('data-id')!.split('-').map(Number);
                        handleCellAction(tr, tc);
                      }
                    }}
                    data-id={id}
                    className={`
                      relative rounded-lg flex items-center justify-center text-3xl cursor-pointer transition-all duration-200
                      ${isPath ? (isMazeCorrect ? 'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.8)]' : 'bg-emerald-400 shadow-lg') : 'bg-slate-50'}
                      ${isWall ? 'bg-slate-300/20' : 'hover:bg-purple-50'}
                      ${isStart ? 'bg-red-100 border-4 border-red-400' : ''}
                      ${isEnd ? 'bg-emerald-100 border-4 border-emerald-400' : ''}
                    `}
                  >
                    {isStart && <span className="z-20 text-4xl">🎬</span>}
                    {isEnd && <span className="z-20 text-4xl">💻</span>}
                    {isStar && !isCollected && (
                      <motion.div
                        animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="z-20 text-3xl"
                      >
                        ⭐
                      </motion.div>
                    )}
                    {isWall && (
                      <div className="w-full h-full bg-purple-900/5 rounded-lg border border-purple-100/20" />
                    )}
                    {isPath && !isStart && !isEnd && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-5 h-5 bg-white rounded-full shadow-sm"
                      />
                    )}
                  </motion.div>
                );
              })
            )}
          </div>
          
          {/* Visual Line connecting the path */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none p-4" style={{ zIndex: 5 }}>
            <polyline
              points={mazePath.map(id => {
                const [r, c] = id.split('-').map(Number);
                const cellSize = 600 / GRID_SIZE;
                return `${c * (cellSize + 1) + cellSize/2},${r * (cellSize + 1) + cellSize/2}`;
              }).join(' ')}
              fill="none"
              stroke={isMazeCorrect ? "#3b82f6" : "white"}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={isMazeCorrect ? "1" : "0.8"}
              className={isMazeCorrect ? "animate-pulse" : ""}
            />
          </svg>

          {/* Error Overlay */}
          <AnimatePresence>
            {showError && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none"
              >
                <div className="bg-red-500 text-white px-8 py-4 rounded-full font-black text-2xl shadow-2xl border-4 border-white">
                  OPS! POR AÍ NÃO! ❌
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-6 flex gap-6">
          <button 
            onClick={resetMaze}
            className="bg-slate-100 px-10 py-3 rounded-2xl font-black text-xl text-slate-600 hover:bg-slate-200 transition-colors shadow-md border-2 border-slate-200"
          >
            Recomeçar 🔄
          </button>
        </div>

        {isMazeCorrect && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mt-8 flex flex-col items-center gap-4"
          >
            <div className="bg-emerald-100 text-emerald-700 px-8 py-3 rounded-2xl font-black text-xl shadow-lg border-4 border-emerald-200">
              CONSEGUIU! VOCÊ É DEMAIS! 🌟
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setStep('congrats')}
              className="bg-purple-500 hover:bg-purple-600 text-white font-black py-4 px-12 rounded-2xl shadow-xl flex items-center gap-3 text-xl transition-all border-b-6 border-purple-700"
            >
              PRÓXIMA AVENTURA!
              <ArrowRight className="w-6 h-6" />
            </motion.button>
          </motion.div>
        )}
      </div>
    );
  };

  return (
    <div className={`min-h-screen w-full flex flex-col items-center justify-center p-2 relative transition-colors duration-700 ${step === 'puzzle' ? 'bg-emerald-50' : step === 'coloring' ? 'bg-blue-50' : 'bg-pink-50'}`}>
      {/* Background Elements */}
      <motion.div 
        animate={{ y: [0, -20, 0], rotate: [0, 5, -5, 0] }}
        transition={{ duration: 5, repeat: Infinity }}
        className={`absolute top-10 left-10 opacity-20 transition-colors ${step === 'puzzle' ? 'text-emerald-400' : 'text-blue-400'}`}
      >
        <Cloud className="w-24 h-24" />
      </motion.div>
      <motion.div 
        animate={{ scale: [1, 1.2, 1], rotate: [0, 15, -15, 0] }}
        transition={{ duration: 4, repeat: Infinity }}
        className={`absolute bottom-10 right-10 opacity-20 transition-colors ${step === 'puzzle' ? 'text-emerald-500' : 'text-yellow-400'}`}
      >
        <Star className="w-20 h-20 fill-current" />
      </motion.div>
      <motion.div 
        animate={{ x: [0, 20, 0], opacity: [0.1, 0.2, 0.1] }}
        transition={{ duration: 6, repeat: Infinity }}
        className={`absolute top-1/2 -left-10 rotate-12 transition-colors ${step === 'puzzle' ? 'text-emerald-300' : 'text-pink-400'}`}
      >
        <Sparkles className="w-40 h-40" />
      </motion.div>
      
      {/* Floating Emojis for extra ludic feel */}
      <motion.div animate={{ y: [0, -100], opacity: [0, 1, 0] }} transition={{ duration: 10, repeat: Infinity, delay: 1 }} className="absolute bottom-0 left-1/4 text-4xl pointer-events-none">🎈</motion.div>
      <motion.div animate={{ y: [0, -120], opacity: [0, 1, 0] }} transition={{ duration: 12, repeat: Infinity, delay: 4 }} className="absolute bottom-0 right-1/4 text-4xl pointer-events-none">🎨</motion.div>
      <motion.div animate={{ y: [0, -80], opacity: [0, 1, 0] }} transition={{ duration: 8, repeat: Infinity, delay: 7 }} className="absolute bottom-0 left-1/2 text-4xl pointer-events-none">🍦</motion.div>

      <AnimatePresence mode="wait">
        {isGeneratingImages && (
          <motion.div
            key="generating"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/80 backdrop-blur-md z-[100] flex flex-col items-center justify-center text-center p-8"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="mb-8"
            >
              <Loader2 className="w-24 h-24 text-pink-500" />
            </motion.div>
            <h2 className="text-4xl font-black text-pink-600 mb-4 tracking-tighter">
              GERANDO SUA AVENTURA... 🎨✨
            </h2>
            <p className="text-xl text-slate-500 font-bold italic">
              Estamos preparando desafios mágicos só para você!
            </p>
          </motion.div>
        )}

        {step === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 1.5, rotate: 10 }}
            className="w-full max-w-2xl bg-white/95 backdrop-blur-2xl p-8 rounded-[3rem] shadow-[0_32px_64px_-12px_rgba(244,114,182,0.3)] border-[8px] border-pink-100 text-center z-10"
          >
            <motion.div 
              animate={{ 
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="mb-6 flex justify-center"
            >
              <div className="bg-gradient-to-br from-pink-400 via-rose-500 to-purple-600 p-6 rounded-[2rem] shadow-2xl transform -rotate-3">
                <GraduationCap className="w-20 h-20 text-white" />
              </div>
            </motion.div>
            
            <h1 className="text-5xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-600 to-purple-600 mb-4 tracking-tight drop-shadow-sm">
              Aventura do Saber!
            </h1>
            <p className="text-2xl text-slate-500 mb-10 font-black italic">
              Preparado para brilhar? ✨
            </p>

            <form onSubmit={handleStartQuiz} className="space-y-8">
              <div className="text-center relative">
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-pink-500 text-white px-4 py-1 rounded-full text-lg font-black shadow-lg"
                >
                  Diga seu nome! 👇
                </motion.div>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="NOME..."
                  className="w-full px-8 py-6 rounded-[2rem] border-4 border-pink-50 focus:border-pink-400 focus:ring-[1rem] focus:ring-pink-100/50 outline-none transition-all text-4xl font-black text-center placeholder:text-slate-100 text-pink-500 uppercase tracking-tighter"
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.05, rotate: 1, y: -3 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                className="w-full bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white font-black py-6 rounded-[2rem] shadow-[0_15px_40px_rgba(244,114,182,0.4)] flex items-center justify-center gap-4 transition-all text-3xl uppercase tracking-widest border-b-6 border-rose-700"
              >
                VAMOS NESSA!
                <Rocket className="w-10 h-10 animate-bounce" />
              </motion.button>
            </form>
          </motion.div>
        )}

        {step === 'puzzle' && (
          <motion.div
            key="puzzle"
            initial={{ opacity: 0, scale: 0.9, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.1, y: -50 }}
            className="w-full max-w-6xl bg-white/90 backdrop-blur-xl p-8 rounded-[4rem] shadow-2xl border-[10px] border-emerald-100 text-center z-10 flex flex-col md:flex-row gap-12 items-center justify-center"
          >
            {/* Board Side */}
            <div className="flex-shrink-0 flex flex-col items-center">
              <div className="inline-block bg-emerald-500 text-white px-8 py-3 rounded-full text-2xl font-black mb-6 shadow-lg transform -rotate-2">
                DESAFIO MÁGICO! 🧩
              </div>
              <h2 className="text-5xl font-display font-black text-emerald-800 mb-4">
                Monte o WIT!
              </h2>
              <p className="text-xl text-emerald-600 mb-8 font-bold">
                Arraste as peças para a base!
              </p>

              <div 
                id="puzzle-board-container"
                className="grid grid-cols-2 gap-4 p-6 bg-emerald-200/30 rounded-[3rem] relative shadow-inner border-4 border-emerald-100" 
                style={{ width: '600px', height: '600px' }}
              >
                {/* Base Ghost Image */}
                <div 
                  className="absolute inset-6 opacity-20 pointer-events-none rounded-3xl grayscale"
                  style={{
                    backgroundImage: `url(${WIT_IMAGE_URL})`,
                    backgroundSize: '100% 100%',
                  }}
                />
                
                {board.map((pieceId, slotIdx) => (
                  <div
                    key={slotIdx}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = parseInt(e.dataTransfer.getData('pieceId'));
                      handlePlacePiece(id, slotIdx);
                    }}
                    className={`w-full h-full rounded-2xl border-4 border-dashed transition-all duration-300 flex items-center justify-center relative overflow-hidden group
                      ${pieceId !== null ? 'border-transparent shadow-xl' : 'border-emerald-200 bg-white/40 hover:bg-emerald-100/60'}
                    `}
                  >
                    {pieceId !== null ? (
                      <motion.div
                        layoutId={`piece-${pieceId}`}
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('pieceId', pieceId.toString());
                          setDraggedPiece(pieceId);
                        }}
                        onClick={() => handleReturnToTray(pieceId, slotIdx)}
                        className="w-full h-full cursor-grab active:cursor-grabbing"
                        style={{
                          backgroundImage: `url(${WIT_IMAGE_URL})`,
                          backgroundSize: '536px 536px',
                          backgroundPosition: `-${(pieceId % 2) * 268}px -${Math.floor(pieceId / 2) * 268}px`,
                        }}
                      />
                    ) : (
                      <Sparkles className="w-12 h-12 text-emerald-100 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={downloadPuzzle}
                className="mt-8 bg-emerald-100 text-emerald-700 font-black py-4 px-8 rounded-2xl shadow-md flex items-center gap-3 text-lg transition-all border-2 border-emerald-200 hover:bg-emerald-200"
              >
                <Download className="w-6 h-6" />
                BAIXAR MEU QUEBRA-CABEÇA
              </motion.button>
            </div>

            {/* Tray Side */}
            <div className="w-80 bg-emerald-100/40 p-8 rounded-[3rem] border-4 border-white shadow-2xl relative overflow-hidden flex-shrink-0">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-400/10 rounded-full blur-3xl" />
              <h3 className="text-2xl font-black text-emerald-700 mb-8 uppercase tracking-tighter flex items-center justify-center gap-3">
                <Star className="w-6 h-6 fill-emerald-500 text-emerald-500" />
                PEÇAS
              </h3>
              <div className="grid grid-cols-2 gap-6">
                {tray.map((pieceId) => (
                  <motion.div
                    key={pieceId}
                    layoutId={`piece-${pieceId}`}
                    draggable
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('pieceId', pieceId.toString());
                      setDraggedPiece(pieceId);
                    }}
                    className="w-28 h-28 rounded-2xl shadow-xl cursor-grab active:cursor-grabbing border-4 border-white bg-white"
                    style={{
                      backgroundImage: `url(${WIT_IMAGE_URL})`,
                      backgroundSize: '224px 224px',
                      backgroundPosition: `-${(pieceId % 2) * 112}px -${Math.floor(pieceId / 2) * 112}px`,
                    }}
                  />
                ))}
                {tray.length === 0 && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="col-span-full py-12 text-emerald-600 font-black text-2xl italic"
                  >
                    PRONTO! 🌟
                  </motion.div>
                )}
              </div>
              <p className="mt-8 text-sm text-emerald-800 font-black bg-white/50 py-3 px-4 rounded-2xl leading-tight">
                💡 Arraste para o quadro ou clique para voltar!
              </p>
            </div>
          </motion.div>
        )}

        {step === 'coloring' && (
          <motion.div
            key="coloring"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="w-full max-w-4xl bg-white/90 backdrop-blur-xl p-8 rounded-[4rem] shadow-2xl border-[10px] border-blue-100 text-center z-10 flex flex-col items-center justify-center"
          >
            <div className="inline-block bg-blue-500 text-white px-8 py-3 rounded-full text-2xl font-black mb-6 shadow-lg transform rotate-2">
              HORA DE COLORIR! 🎨
            </div>
            
            <div className="w-full flex flex-col items-center">
              <ColoringBook />
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setStep('matching')}
                className="mt-8 bg-blue-500 hover:bg-blue-600 text-white font-black py-5 px-16 rounded-3xl shadow-xl flex items-center gap-4 text-2xl transition-all border-b-8 border-blue-700"
              >
                PRÓXIMA AVENTURA!
                <ArrowRight className="w-8 h-8" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {step === 'matching' && (
          <motion.div
            key="matching"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="w-full max-w-5xl bg-white/90 backdrop-blur-xl p-8 rounded-[4rem] shadow-2xl border-[10px] border-purple-100 text-center z-10 flex flex-col items-center justify-center"
          >
            <MazeGame />
          </motion.div>
        )}

        {step === 'congrats' && (
          <motion.div
            key="congrats"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full max-w-6xl bg-white/90 backdrop-blur-xl p-12 rounded-[5rem] shadow-2xl border-[12px] border-purple-100 text-center z-10 flex flex-col items-center justify-center"
          >
            <CongratsScreen />
          </motion.div>
        )}

        {step === 'quiz' && (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full max-w-xl bg-white/90 backdrop-blur-md p-6 rounded-3xl shadow-2xl border-4 border-blue-200 z-10"
          >
            {/* Progress Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="bg-blue-100 p-1.5 rounded-lg">
                  <Star className="w-5 h-5 text-blue-500 fill-blue-500" />
                </div>
                <span className="font-bold text-blue-600 text-base">
                  Questão {currentQuestionIndex + 1} de {QUESTIONS.length}
                </span>
              </div>
              <div className="text-slate-400 font-bold text-sm">
                {studentName}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-slate-100 rounded-full mb-6 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${((currentQuestionIndex + 1) / QUESTIONS.length) * 100}%` }}
                className="h-full bg-blue-400 rounded-full"
              />
            </div>

            {/* Question Content */}
            <div className="text-center mb-6">
              <motion.div
                key={currentQuestionIndex}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="flex flex-col items-center"
              >
                <div className="mb-4 p-3 bg-slate-50 rounded-2xl">
                  {QUESTIONS[currentQuestionIndex].icon}
                </div>
                <h2 className="text-2xl font-display font-bold text-slate-800 leading-tight">
                  {QUESTIONS[currentQuestionIndex].text}
                </h2>
              </motion.div>
            </div>

            {/* Options Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {QUESTIONS[currentQuestionIndex].options.map((option, idx) => (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.02, backgroundColor: '#f0f9ff' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleAnswer(idx)}
                  className="p-4 text-left rounded-xl border-2 border-slate-100 hover:border-blue-300 transition-all group relative overflow-hidden"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-50 text-blue-500 font-bold text-base group-hover:bg-blue-500 group-hover:text-white transition-colors">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-lg font-medium text-slate-700">
                      {option}
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {step === 'result' && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-5xl bg-white/95 backdrop-blur-xl p-8 rounded-[3rem] shadow-2xl border-[10px] border-yellow-200 text-center z-10 overflow-y-auto max-h-[90vh]"
          >
            <div className="mb-6 flex justify-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="bg-yellow-100 p-6 rounded-full shadow-lg"
              >
                <Trophy className="w-20 h-20 text-yellow-500" />
              </motion.div>
            </div>

            <h2 className="text-5xl font-black text-slate-800 mb-2 tracking-tighter">
              Parabéns, {studentName}! 🌟
            </h2>
            <p className="text-xl text-slate-500 mb-8 font-bold italic">
              Sua jornada foi incrível! Veja seu relatório completo abaixo:
            </p>

            <div className="mb-10 rounded-[2.5rem] border-8 border-slate-50 shadow-inner overflow-hidden print-container">
              <CertificateReport showQuiz />
            </div>

            <div className="grid grid-cols-1 gap-6 max-w-md mx-auto no-print">
              <motion.button
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                onClick={downloadPDF}
                disabled={isGenerating}
                className={`w-full bg-blue-500 hover:bg-blue-600 text-white font-black py-6 rounded-3xl flex items-center justify-center gap-4 transition-all text-2xl shadow-xl border-b-8 border-blue-700 ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Printer className="w-8 h-8" />
                {isGenerating ? 'GERANDO...' : 'IMPRIMIR RELATÓRIO'}
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                onClick={resetQuiz}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-black py-6 rounded-3xl flex items-center justify-center gap-4 transition-all text-xl shadow-xl border-b-8 border-slate-950"
              >
                RECOMEÇAR TUDO 🔄
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Decoration */}
      <div className={`fixed bottom-0 left-0 w-full h-2 transition-all duration-700 ${step === 'puzzle' ? 'bg-emerald-500' : step === 'coloring' ? 'bg-blue-500' : step === 'matching' ? 'bg-purple-500' : step === 'congrats' ? 'bg-yellow-500' : 'bg-gradient-to-r from-pink-300 via-blue-300 to-yellow-300'}`} />
    </div>
  );
}
