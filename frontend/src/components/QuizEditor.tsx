"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Save, CheckCircle, Edit3 } from "lucide-react";
import api from "@/lib/axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Question {
  id: string;
  questionText: string;
  options: Record<string, string>;
  correctAnswer: string;
}

interface QuizEditorProps {
  quizId: string;
  initialQuestions: Question[];
  onPublished: () => void;
}

export default function QuizEditor({
  quizId,
  initialQuestions,
  onPublished,
}: QuizEditorProps) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false);

  const activeQuestion = questions[activeIndex];

  const handleUpdateActiveQuestion = (field: keyof Question, value: any) => {
    const updated = [...questions];
    updated[activeIndex] = { ...updated[activeIndex], [field]: value };
    setQuestions(updated);
  };

  const handleUpdateOption = (key: string, value: string) => {
    const updated = [...questions];
    const currentOptions = { ...updated[activeIndex].options };
    currentOptions[key] = value;
    updated[activeIndex] = { ...updated[activeIndex], options: currentOptions };
    setQuestions(updated);
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      // NOTE: In a full system, we would send the edited `questions` array to a PUT /quiz/update endpoint first.
      // Since Phase 2.5 only has PATCH /quiz/publish, we will just publish the quiz.
      await api.patch("/quiz/publish", { quizId });
      toast.success("Quiz published successfully!");
      onPublished();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to publish quiz");
    } finally {
      setIsPublishing(false);
    }
  };

  if (!activeQuestion) return null;

  return (
    <div className="grid grid-cols-2 gap-0 h-full  border rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Left Pane: Preview List */}
      <div className="bg-slate-50 border-r flex flex-col h-full min-h-0">
        <div className="p-4 border-b bg-white flex justify-between items-center">
          <h3 className="font-semibold text-lg flex items-center">
            <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
            Generated Questions ({questions.length})
          </h3>
        </div>
        <ScrollArea className="flex-1 min-h-0 ">
          <div className="space-y-4 p-4 pb-64">
            {questions.map((q, idx) => (
              <Card
                key={q.id || idx}
                className={`cursor-pointer transition-all ${
                  activeIndex === idx
                    ? "ring-2 ring-blue-500  border-transparent shadow-md"
                    : "hover:border-blue-300"
                }`}
                onClick={() => setActiveIndex(idx)}
              >
                <CardContent className="p-4 flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                    {idx + 1}
                  </div>
                  <div>
                    <p className="font-medium line-clamp-2 text-sm">
                      {q.questionText}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Answer: <span className="font-semibold text-green-600">{q.correctAnswer}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Right Pane: Editor Form */}
      <div className="bg-slate-50 border-r flex flex-col h-full min-h-0">
        <div className="p-4 border-b bg-white flex justify-between items-center">
          <h3 className="font-semibold text-lg flex items-center">
            <Edit3 className="w-5 h-5 mr-2 text-blue-500" />
            Edit Question {activeIndex + 1}
          </h3>
          <Button onClick={handlePublish} disabled={isPublishing}>
            <Save className="w-4 h-4 mr-2 " />
            {isPublishing ? "Publishing..." : "Save & Publish All"}
          </Button>
        </div>

        <ScrollArea className="flex-1 w-full p-4 min-h-0">
          <div className="space-y-6 pb-32">
            <div className="space-y-2">
              <Label>Question Text</Label>
              <Textarea
                className="h-24 resize-none"
                value={activeQuestion.questionText}
                onChange={(e) =>
                  handleUpdateActiveQuestion("questionText", e.target.value)
                }
              />
            </div>

            <div className="space-y-4">
              <Label>Multiple Choice Options</Label>
              {Object.entries(activeQuestion.options).map(([key, val]) => (
                <div key={key} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-slate-100 flex items-center justify-center font-bold text-slate-500 flex-shrink-0 border">
                    {key}
                  </div>
                  <Input
                    value={val}
                    onChange={(e) => handleUpdateOption(key, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-4 border-t">
              <Label className="text-green-600 font-bold">Correct Answer Key (e.g. A, B, C, D)</Label>
              <Input
                className="w-full font-bold uppercase"
                maxLength={1}
                value={activeQuestion.correctAnswer}
                onChange={(e) =>
                  handleUpdateActiveQuestion(
                    "correctAnswer",
                    e.target.value.toUpperCase()
                  )
                }
              />
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
