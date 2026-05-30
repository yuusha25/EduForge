"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, AlertCircle, PlayCircle 
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Question {
  id: string;
  questionText: string;
  options: string[];
}

interface QuizData {
  id: string;
  title: string;
  questions: Question[];
}

export default function ExamPage({
  params,
}: {
  params: Promise<{ id: string; quizId: string }>;
}) {
  const router = useRouter();
  const unwrappedParams = use(params);
  const { id: classId, quizId } = unwrappedParams;

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Attempt states
  const [hasAttempted, setHasAttempted] = useState(false);
  const [previousScore, setPreviousScore] = useState<number | null>(null);

  // Execution states
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  
  // Submission states
  const [isSubmitConfirmOpen, setIsSubmitConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [finalResult, setFinalResult] = useState<{ score: number; correctCount: number; total: number } | null>(null);

  useEffect(() => {
    fetchQuizData();
  }, [quizId]);

  const fetchQuizData = async () => {
    try {
      const response = await api.get(`/quiz/${quizId}`);
      setQuiz(response.data.data.quiz);
      setHasAttempted(response.data.data.hasAttempted);
      setPreviousScore(response.data.data.previousScore);
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to load quiz");
      // Go back if unauthorized
      setTimeout(() => router.push(`/dashboard/classes/${classId}`), 2000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (questionId: string, option: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const handleSubmitExam = async () => {
    setIsSubmitConfirmOpen(false);
    setIsSubmitting(true);
    
    // Format answers for API
    const formattedAnswers = Object.entries(answers).map(([qId, ans]) => ({
      questionId: qId,
      answer: ans
    }));

    const toastId = toast.loading("Submitting answers...");

    try {
      const response = await api.post("/quiz/submit", {
        quizId,
        answers: formattedAnswers
      });
      
      toast.success("Exam submitted successfully!", { id: toastId });
      setFinalResult({
        score: response.data.data.score,
        correctCount: response.data.data.correctCount,
        total: response.data.data.totalQuestions
      });
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to submit exam", { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <div className="text-center space-y-4">
          <PlayCircle className="w-12 h-12 text-blue-500 animate-pulse mx-auto" />
          <h2 className="text-xl font-semibold text-slate-700">Loading Exam Engine...</h2>
        </div>
      </div>
    );
  }

  if (!quiz) return null;

  // --- RESULT VIEW ---
  if (finalResult || hasAttempted) {
    const score = finalResult?.score ?? previousScore ?? 0;
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50 p-6">
        <Card className="w-full max-w-2xl text-center shadow-xl border-t-8 border-t-blue-600">
          <CardContent className="pt-8 pb-8">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-2" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-2">Exam Completed!</h1>
            <p className="text-lg text-slate-600 mb-8">You have successfully submitted your answers.</p>
            
            <div className="bg-blue-50 rounded-2xl p-4 mb-4 inline-block min-w-[300px]">
              <p className="text-sm uppercase tracking-widest text-blue-600 font-bold mb-2">Final Score</p>
              <div className="text-6xl font-black text-blue-900">{score.toFixed(0)}</div>
              {finalResult && (
                <p className="text-slate-600 mt-2 font-medium">
                  {finalResult.correctCount} out of {finalResult.total} correct
                </p>
              )}
            </div>
            
            <div>
              <Button 
                size="lg" 
                className="px-8 h-12 text-lg"
                onClick={() => router.push(`/dashboard/classes/${classId}`)}
              >
                Return to Class
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const questions = quiz.questions;
  const currentQuestion = questions[currentQIndex];
  const isLastQuestion = currentQIndex === questions.length - 1;
  const progressPercent = ((currentQIndex + 1) / questions.length) * 100;
  const allAnswered = questions.every(q => answers[q.id]);

  // --- EXAM EXECUTION ENGINE (Focus Mode) ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* TOP NAVIGATION BAR */}
      <header className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/classes/${classId}`)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h2 className="font-bold text-slate-900 truncate max-w-sm">{quiz.title}</h2>
              <p className="text-xs text-slate-500 font-medium">EduForge Exam Engine</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-sm font-semibold bg-slate-100 px-4 py-1.5 rounded-full text-slate-700">
              Question {currentQIndex + 1} of {questions.length}
            </div>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-slate-100 w-full">
          <div 
            className="h-full bg-blue-600 transition-all duration-300 ease-out" 
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-12 flex flex-col">
        {/* Question Card */}
        <Card className="shadow-lg border-0 bg-white mb-8">
          <CardContent className="p-8 sm:p-10">
            <h3 className="text-2xl sm:text-3xl font-bold leading-relaxed text-slate-800">
              {currentQuestion.questionText}
            </h3>
          </CardContent>
        </Card>

        {/* Options Grid */}
        <div className="grid gap-4 flex-1">
          {currentQuestion.options.map((option, idx) => {
            // Using letters A, B, C, D...
            const letter = String.fromCharCode(65 + idx);
            const isSelected = answers[currentQuestion.id] === option;
            
            return (
              <button
                key={idx}
                onClick={() => handleSelectOption(currentQuestion.id, option)}
                className={`
                  text-left w-full p-5 rounded-xl border-2 transition-all duration-200 flex items-center gap-4 group
                  ${isSelected 
                    ? "border-blue-600 bg-blue-50/50 shadow-md transform scale-[1.01]" 
                    : "border-slate-200 hover:border-blue-300 hover:bg-slate-50 bg-white"
                  }
                `}
              >
                <div className={`
                  w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold transition-colors
                  ${isSelected 
                    ? "bg-blue-600 text-white" 
                    : "bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600"
                  }
                `}>
                  {letter}
                </div>
                <div className={`text-lg font-medium ${isSelected ? "text-slate-900" : "text-slate-700"}`}>
                  {option}
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* BOTTOM NAVIGATION BAR */}
      <footer className="bg-white border-t p-6 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Button 
            variant="outline" 
            size="lg"
            className="w-32 h-14"
            disabled={currentQIndex === 0}
            onClick={() => setCurrentQIndex(prev => prev - 1)}
          >
            <ChevronLeft className="w-5 h-5 mr-2" /> Previous
          </Button>

          {!isLastQuestion ? (
            <Button 
              size="lg"
              className="w-32 h-14 bg-slate-900 hover:bg-slate-800"
              onClick={() => setCurrentQIndex(prev => prev + 1)}
            >
              Next <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          ) : (
            <Button 
              size="lg"
              className={`h-14 px-8 ${allAnswered ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-300 hover:bg-slate-400'}`}
              onClick={() => setIsSubmitConfirmOpen(true)}
              disabled={isSubmitting}
            >
              Submit Exam
            </Button>
          )}
        </div>
      </footer>

      {/* SUBMISSION CONFIRMATION DIALOG */}
      <AlertDialog open={isSubmitConfirmOpen} onOpenChange={setIsSubmitConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-xl">
              <AlertCircle className="w-6 h-6 text-amber-500" />
              Submit Exam?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base text-slate-600 mt-2">
              {!allAnswered 
                ? "You have unanswered questions. Are you sure you want to submit your exam early?" 
                : "Are you sure you want to submit your exam? You cannot change your answers after submission."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleSubmitExam}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Yes, Submit Now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
