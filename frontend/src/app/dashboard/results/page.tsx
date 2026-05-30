"use client";

import { useEffect, useState } from "react";
import api from "@/lib/axios";
import { toast } from "sonner";
import { format } from "date-fns";
import { Loader2, Search, Trophy, BookOpen, FileQuestion, ArrowLeft, ChevronRight } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface QuizAttempt {
  id: string;
  score: number;
  createdAt: string;
  quiz: {
    title: string;
    class: {
      name: string;
    };
  };
  student?: {
    name: string;
    email: string;
  };
}

export default function ResultsPage() {
  const [results, setResults] = useState<QuizAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<"GURU" | "SISWA" | null>(null);
  
  // Drill-down State
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [selectedQuiz, setSelectedQuiz] = useState<string | null>(null);

  // Filter state for GURU
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        setUserRole(parsed.role);
      }
    }
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      const response = await api.get("/result");
      setResults(response.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to load results");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredResults = results.filter((r) => {
    if (userRole !== "GURU") return true;
    const q = searchQuery.toLowerCase();
    const studentName = r.student?.name?.toLowerCase() || "";
    const quizTitle = r.quiz.title.toLowerCase();
    const className = r.quiz.class.name.toLowerCase();
    
    return studentName.includes(q) || quizTitle.includes(q) || className.includes(q);
  });

  if (isLoading) {
    return (
      <div className="flex h-[50vh] w-full items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // --- Grouping Logic ---
  const groupedSiswa: Record<string, QuizAttempt[]> = {};
  const groupedGuru: Record<string, Record<string, QuizAttempt[]>> = {};

  filteredResults.forEach((r) => {
    const className = r.quiz.class.name;
    const quizTitle = r.quiz.title;

    if (userRole === "SISWA") {
      if (!groupedSiswa[className]) groupedSiswa[className] = [];
      groupedSiswa[className].push(r);
    } else {
      if (!groupedGuru[className]) groupedGuru[className] = {};
      if (!groupedGuru[className][quizTitle]) groupedGuru[className][quizTitle] = [];
      groupedGuru[className][quizTitle].push(r);
    }
  });

  // --- RENDERERS ---

  const renderSiswaView = () => {
    if (!selectedClass) {
      // LEVEL 1: CLASS LIST
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(groupedSiswa).map(([className, attempts]) => (
            <Card 
              key={className} 
              className="cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group"
              onClick={() => setSelectedClass(className)}
            >
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">{className}</h3>
                    <p className="text-slate-500 text-sm">{attempts.length} Quizzes Taken</p>
                  </div>
                </div>
                <ChevronRight className="text-slate-300 group-hover:text-blue-500" />
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    // LEVEL 2: QUIZZES TABLE FOR SELECTED CLASS
    const attempts = groupedSiswa[selectedClass];
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => setSelectedClass(null)} className="mb-2 text-slate-500 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Classes
        </Button>
        <Card className="shadow-sm border-0 ring-1 ring-slate-200">
          <CardHeader className="bg-white border-b px-6 py-4">
            <CardTitle className="text-xl flex items-center text-slate-800">
              <BookOpen className="w-5 h-5 mr-3 text-blue-500" />
              {selectedClass}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-semibold text-slate-600 pl-6">Quiz Title</TableHead>
                  <TableHead className="font-semibold text-slate-600">Date Taken</TableHead>
                  <TableHead className="font-semibold text-slate-600 text-right pr-6">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.map((result) => {
                  const isPassed = result.score >= 70;
                  return (
                    <TableRow key={result.id} className="hover:bg-slate-50/50">
                      <TableCell className="text-slate-900 font-medium pl-6">{result.quiz.title}</TableCell>
                      <TableCell className="text-slate-500">
                        {format(new Date(result.createdAt), "MMM d, yyyy h:mm a")}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-3">
                          <span className="font-bold text-slate-900">{result.score.toFixed(0)}</span>
                          <Badge 
                            variant={isPassed ? "default" : "destructive"}
                            className={isPassed ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-red-100 text-red-700 hover:bg-red-200"}
                          >
                            {isPassed ? "Passed" : "Failed"}
                          </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  };

  const renderGuruView = () => {
    if (!selectedClass) {
      // LEVEL 1: CLASS LIST
      if (Object.keys(groupedGuru).length === 0 && searchQuery) {
        return <div className="text-center py-10 text-slate-500">No results match your search query.</div>;
      }
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(groupedGuru).map(([className, quizzes]) => (
            <Card 
              key={className} 
              className="cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group"
              onClick={() => setSelectedClass(className)}
            >
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">{className}</h3>
                    <p className="text-slate-500 text-sm">{Object.keys(quizzes).length} Quizzes</p>
                  </div>
                </div>
                <ChevronRight className="text-slate-300 group-hover:text-blue-500" />
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    if (!selectedQuiz) {
      // LEVEL 2: QUIZ LIST FOR SELECTED CLASS
      const quizzes = groupedGuru[selectedClass];
      return (
        <div className="space-y-6">
          <Button variant="ghost" onClick={() => setSelectedClass(null)} className="text-slate-500 hover:text-slate-900 -ml-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Classes
          </Button>
          <div className="flex items-center gap-3 pb-4 border-b">
            <BookOpen className="w-8 h-8 text-blue-500" />
            <h2 className="text-2xl font-bold text-slate-800">{selectedClass}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(quizzes).map(([quizTitle, attempts]) => (
              <Card 
                key={quizTitle} 
                className="cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group"
                onClick={() => setSelectedQuiz(quizTitle)}
              >
                <CardContent className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <FileQuestion className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">{quizTitle}</h4>
                      <p className="text-slate-500 text-xs">{attempts.length} Submissions</p>
                    </div>
                  </div>
                  <ChevronRight className="text-slate-300 group-hover:text-indigo-500" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      );
    }

    // LEVEL 3: RESULTS TABLE FOR SELECTED QUIZ
    const attempts = groupedGuru[selectedClass][selectedQuiz];
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => setSelectedQuiz(null)} className="mb-2 text-slate-500 hover:text-slate-900 -ml-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Quizzes
        </Button>
        <Card className="shadow-sm border-0 ring-1 ring-slate-200">
          <CardHeader className="bg-white border-b px-6 py-4">
            <div className="flex flex-col">
              <span className="text-xs text-blue-500 font-medium mb-1 uppercase tracking-wider">{selectedClass}</span>
              <CardTitle className="text-xl flex items-center text-slate-800">
                <FileQuestion className="w-5 h-5 mr-3 text-indigo-500" />
                {selectedQuiz}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-semibold text-slate-600 pl-6">Student Name</TableHead>
                  <TableHead className="font-semibold text-slate-600">Date Taken</TableHead>
                  <TableHead className="font-semibold text-slate-600 text-right pr-6">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.map((result) => {
                  const isPassed = result.score >= 70;
                  return (
                    <TableRow key={result.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-medium text-slate-900 pl-6">
                        {result.student?.name}
                        <span className="block text-xs font-normal text-slate-500">{result.student?.email}</span>
                      </TableCell>
                      <TableCell className="text-slate-500">
                        {format(new Date(result.createdAt), "MMM d, yyyy h:mm a")}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-3">
                          <span className="font-bold text-slate-900">{result.score.toFixed(0)}</span>
                          <Badge 
                            variant={isPassed ? "default" : "destructive"}
                            className={isPassed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}
                          >
                            {isPassed ? "Passed" : "Failed"}
                          </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Trophy className="w-8 h-8 text-amber-500" />
            Exam Results
          </h1>
          <p className="text-slate-500 mt-2">
            {userRole === "SISWA" 
              ? "View your personal quiz scores grouped by class." 
              : "Master Gradebook: View scores grouped by class and quiz."}
          </p>
        </div>
        {userRole === "GURU" && (
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Search student, class, or quiz..." 
              className="pl-9 h-10 bg-white border-slate-200"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}
      </div>

      {results.length === 0 ? (
        <Card className="border-dashed bg-slate-50">
          <CardContent className="flex flex-col items-center justify-center p-12 text-slate-500">
            <Trophy className="w-12 h-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">No results found.</p>
            <p className="text-sm">
              {userRole === "SISWA" 
                ? "You haven't taken any quizzes yet." 
                : "None of your students have taken any quizzes yet."}
            </p>
          </CardContent>
        </Card>
      ) : userRole === "SISWA" ? (
        renderSiswaView()
      ) : (
        renderGuruView()
      )}
    </div>
  );
}
