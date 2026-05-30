"use client";

import { use, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, FileText, Video, UploadCloud, 
  Sparkles, Loader2, Plus, CheckCircle, BookOpen, FileQuestion
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";

import QuizEditor from "@/components/QuizEditor";

interface Section {
  id: string;
  title: string;
  orderIndex: number;
  materials: Material[];
  quizzes: Quiz[];
}

interface Material {
  id: string;
  title: string;
  fileUrl: string;
  fileType: string;
}

interface Quiz {
  id: string;
  title: string;
  status: string;
}

export default function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const unwrappedParams = use(params);
  const classId = unwrappedParams.id;

  const [classData, setClassData] = useState<any>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [finalExams, setFinalExams] = useState<any[]>([]);
  const [userRole, setUserRole] = useState<"GURU" | "SISWA" | null>(null);
  const [publishedQuizzes, setPublishedQuizzes] = useState<any[]>([]);
  
  // Section Creation State
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState("");

  // Material Upload State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadSectionId, setUploadSectionId] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // AI Quiz Editor State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [generatedQuiz, setGeneratedQuiz] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingFinal, setIsGeneratingFinal] = useState(false);

  // Results State
  const [classResults, setClassResults] = useState<any[]>([]);
  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);
  const [selectedQuizTitle, setSelectedQuizTitle] = useState("");
  const [selectedQuizResults, setSelectedQuizResults] = useState<any[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    let role = null;
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        role = user.role;
        setUserRole(role);
      } catch (e) {}
    }
    fetchClassData();
    fetchSections();
    if (role === "SISWA") {
      fetchPublishedQuizzes();
    } else if (role === "GURU") {
      fetchClassResults();
    }
  }, [classId]);

  const fetchClassResults = async () => {
    try {
      const response = await api.get("/result");
      const filtered = response.data.data.filter((r: any) => r.quiz.class?.id === classId);
      setClassResults(filtered);
    } catch (error) {
      console.error("Failed to fetch class results", error);
    }
  };

  const fetchPublishedQuizzes = async () => {
    try {
      const response = await api.get(`/quiz/class/${classId}`);
      setPublishedQuizzes(response.data.data);
    } catch (error) {
      console.error("Failed to fetch quizzes", error);
    }
  };

  const handleOpenResults = (quizId: string, quizTitle: string) => {
    const resultsForQuiz = classResults.filter((r) => r.quizId === quizId);
    setSelectedQuizTitle(quizTitle);
    setSelectedQuizResults(resultsForQuiz);
    setIsResultsModalOpen(true);
  };

  const fetchClassData = async () => {
    try {
      const response = await api.get("/class/my");
      const cls = response.data.data.find((c: any) => c.id === classId);
      setClassData(cls);
    } catch (error) {
      console.error("Failed to fetch class details", error);
    }
  };

  const getMaterialUrl = (fileUrl: string) => {
    if (!fileUrl) return '#';
    const filename = fileUrl.split('\\').pop()?.split('/').pop();
    return `http://localhost:5000/uploads/${filename}`;
  };

  const fetchSections = async () => {
    try {
      const response = await api.get(`/section/class/${classId}`);
      setSections(response.data.data.sections || []);
      setFinalExams(response.data.data.finalExams || []);
    } catch (error) {
      console.error("Failed to fetch sections", error);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/section/create", {
        classId,
        title: newSectionTitle,
        orderIndex: sections.length + 1
      });
      toast.success("Section created!");
      setIsSectionModalOpen(false);
      setNewSectionTitle("");
      fetchSections();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to create section");
    }
  };

  const handleUploadMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !uploadTitle || !uploadSectionId) return;

    setIsUploading(true);
    const toastId = toast.loading("Uploading material...");

    try {
      const formData = new FormData();
      formData.append("document", uploadFile);
      formData.append("sectionId", uploadSectionId);
      formData.append("title", uploadTitle);

      await api.post("/quiz/upload-material", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Material uploaded successfully!", { id: toastId });
      setIsUploadModalOpen(false);
      setUploadFile(null);
      setUploadTitle("");
      fetchSections();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Upload failed", { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateQuiz = async (materialId: string) => {
    setIsGenerating(true);
    const toastId = toast.loading("AI is generating quiz from material... This may take a minute.", { duration: 100000 });

    try {
      const response = await api.post("/quiz/generate", { materialId });
      toast.success("Quiz generated successfully!", { id: toastId });
      
      setGeneratedQuiz({
        quizId: response.data.data.quiz.id,
        title: response.data.data.quiz.title,
        questions: response.data.data.questions,
      });
      setIsEditorOpen(true);
      fetchSections();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "AI Generation failed.", { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEditDraft = async (quizId: string) => {
    const toastId = toast.loading("Loading draft quiz...");
    try {
      const response = await api.get(`/quiz/draft/${quizId}`);
      toast.success("Draft loaded!", { id: toastId });
      setGeneratedQuiz({
        quizId: response.data.data.id,
        title: response.data.data.title,
        questions: response.data.data.questions,
      });
      setIsEditorOpen(true);
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to load draft.", { id: toastId });
    }
  };

  const handleGenerateFinalExam = async () => {
    setIsGeneratingFinal(true);
    const toastId = toast.loading("AI is compiling the Final Exam across all materials... Please wait.", { duration: 100000 });

    try {
      const response = await api.post("/quiz/generate-final", { classId });
      toast.success("Final Exam generated successfully!", { id: toastId });
      
      setGeneratedQuiz({
        quizId: response.data.data.quiz.id,
        questions: response.data.data.questions,
      });
      setIsEditorOpen(true);
      fetchSections();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to generate Final Exam.", { id: toastId });
    } finally {
      setIsGeneratingFinal(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 w-full mx-auto">
      <Button variant="ghost" className="mb-2" onClick={() => router.push("/dashboard")}>
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>

      {/* TOP PANEL: Class Banner */}
      <Card className="bg-gradient-to-r from-blue-900 to-slate-900 text-white border-0 shadow-lg">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-3xl font-bold mb-2">
                {classData?.name || "Loading Class..."}
              </CardTitle>
              <CardDescription className="text-blue-100 text-base max-w-2xl">
                {classData?.description || "No description provided for this class."}
              </CardDescription>
            </div>
            <div className="bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
              <span className="block text-xs text-blue-200 uppercase font-semibold tracking-wider mb-1">Enrolled</span>
              <span className="text-2xl font-bold">{classData?._count?.members || 0} Students</span>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="flex justify-between items-end mt-8 mb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Syllabus & Materials</h2>
          <p className="text-muted-foreground">
            {userRole === "SISWA" 
              ? "Access your class materials and take quizzes here." 
              : "Manage your sections, upload materials, and generate AI quizzes."}
          </p>
        </div>
        {userRole === "GURU" && (
          <>
            <Button onClick={() => setIsSectionModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Section
            </Button>
            <Dialog open={isSectionModalOpen} onOpenChange={setIsSectionModalOpen}>
              <DialogContent>
              <form onSubmit={handleCreateSection}>
                <DialogHeader>
                  <DialogTitle>Add New Section</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                  <Label>Section Title</Label>
                  <Input 
                    placeholder="e.g. Pertemuan 1: Pengantar Logika" 
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    className="mt-2"
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">Create</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          </>
        )}
      </div>

      {/* BOTTOM PANEL: Sections Accordion */}
      {sections.length === 0 ? (
        <Card className="border-dashed bg-slate-50">
          <CardContent className="flex flex-col items-center justify-center p-12 text-slate-500">
            <BookOpen className="w-12 h-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">No sections found.</p>
            <p className="text-sm">Create your first section to start uploading materials.</p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="multiple" className="w-full space-y-4">
          {sections.map((section) => (
            <AccordionItem key={section.id} value={section.id} className="bg-white border rounded-lg shadow-sm px-4">
              <AccordionTrigger className="hover:no-underline py-4">
                <div className="flex items-center text-lg font-semibold">
                  {section.title}
                  <Badge variant="secondary" className="ml-3 font-normal">
                    {section.materials.length} Materials
                  </Badge>
                  {section.quizzes.some(q => q.status === "PUBLISHED") && (
                    <Badge className="ml-2 bg-green-500 hover:bg-green-600">Quiz Available</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-6 border-t">
                
                {/* Materials List */}
                <div className="space-y-3 mt-4">
                  {section.materials.map((mat) => {
                    let quizForMat = null;
                    if (userRole === "GURU") {
                      quizForMat = section.quizzes.find(q => q.materialId === mat.id);
                    } else {
                      quizForMat = publishedQuizzes.find(q => q.materialId === mat.id);
                    }

                    return (
                      <div key={mat.id} className="w-full flex items-center justify-between p-3 border rounded-md bg-slate-50">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-md flex items-center justify-center shadow-sm">
                            {mat.fileType === "VIDEO" ? <Video className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                          </div>
                          <div>
                            <a 
                              href={getMaterialUrl(mat.fileUrl)} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="font-medium text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                            >
                              {mat.title}
                            </a>
                            <p className="text-xs text-slate-500">{mat.fileType}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {userRole === "GURU" ? (
                            quizForMat ? (
                              quizForMat.status === "PUBLISHED" ? (
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                                    <CheckCircle className="w-3 h-3 mr-1" /> Quiz Published
                                  </Badge>
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-6 px-2 text-xs text-blue-600 border-blue-200 hover:bg-blue-50" 
                                    onClick={() => handleOpenResults(quizForMat.id, quizForMat.title)}
                                  >
                                    View Results
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-amber-600 border-amber-200 bg-amber-50 hover:bg-amber-100 h-6 px-2 py-0 text-xs rounded-full"
                                  onClick={() => handleEditDraft(quizForMat.id)}
                                >
                                  <CheckCircle className="w-3 h-3 mr-1" /> Quiz Draft (Edit)
                                </Button>
                              )
                            ) : (
                              <Button 
                                variant="secondary" 
                                size="sm" 
                                className="text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200"
                                onClick={() => handleGenerateQuiz(mat.id)}
                                disabled={isGenerating || isGeneratingFinal}
                              >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Generate AI Quiz
                              </Button>
                            )
                          ) : (
                            quizForMat && (
                              <Button 
                                size="sm" 
                                className="bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => router.push(`/dashboard/classes/${classId}/quiz/${quizForMat.id}`)}
                              >
                                Mulai Kerjakan
                              </Button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {section.materials.length === 0 && (
                    <div className="text-center py-6 text-slate-500 text-sm italic">
                      No materials uploaded in this section yet.
                    </div>
                  )}
                </div>

                {userRole === "GURU" && (
                  <div className="mt-4">
                    <Button 
                      variant="outline" 
                      className="w-full border-dashed"
                      onClick={() => {
                        setUploadSectionId(section.id);
                        setIsUploadModalOpen(true);
                      }}
                    >
                      <UploadCloud className="w-4 h-4 mr-2 text-slate-500" />
                      Upload Material (PDF/MP4)
                    </Button>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <Separator className="my-10" />

      {/* FINAL EXAM ACTION */}
      {userRole === "GURU" && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 text-center flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
            <FileQuestion className="w-8 h-8" />
          </div>
          <h3 className="text-2xl font-bold text-blue-900 mb-2">Final Evaluation Exam (UTS / UAS)</h3>
          <p className="text-blue-700 max-w-lg mb-6">
            Generate a comprehensive final exam. The AI will automatically read all materials across all sections and extract 3 questions from each to build a massive final test. You can generate a maximum of 2 exams.
          </p>

          <div className="flex flex-col gap-3 mb-6 w-full max-w-md text-left">
            {finalExams.map((exam) => (
              <div key={exam.id} className="flex items-center justify-between p-3 bg-white border border-blue-100 rounded-lg shadow-sm">
                <span className="font-semibold text-blue-900">{exam.title}</span>
                {exam.status === "PUBLISHED" ? (
                  <div className="flex items-center gap-2">
                    <Badge className="bg-green-500 hover:bg-green-600">Published</Badge>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-7 px-2 text-xs" 
                      onClick={() => handleOpenResults(exam.id, exam.title)}
                    >
                      View Results
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" className="text-amber-600 border-amber-200 hover:bg-amber-50" onClick={() => handleEditDraft(exam.id)}>
                    Draft (Edit)
                  </Button>
                )}
              </div>
            ))}
          </div>

          <Button 
            size="lg" 
            className="text-lg h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white shadow-md"
            onClick={handleGenerateFinalExam}
            disabled={isGenerating || isGeneratingFinal || sections.length === 0 || !sections.some(s => s.materials.length > 0) || finalExams.length >= 2}
          >
            {isGeneratingFinal ? (
              <><Loader2 className="w-5 h-5 mr-3 animate-spin" /> Generating Exam...</>
            ) : (
              <><Sparkles className="w-5 h-5 mr-3" /> Generate Ujian Evaluasi</>
            )}
          </Button>
        </div>
      )}

      {userRole === "SISWA" && publishedQuizzes.some(q => q.sectionId === null) && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center flex flex-col items-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
            <FileQuestion className="w-8 h-8" />
          </div>
          <h3 className="text-2xl font-bold text-green-900 mb-2">Ujian Evaluasi Akhir Tersedia!</h3>
          <p className="text-green-700 max-w-lg mb-6">
            Ujian akhir kelas telah dipublikasikan oleh guru. Silakan kerjakan untuk mengukur pemahaman Anda terhadap seluruh materi kelas ini.
          </p>
          <Button 
            size="lg" 
            className="text-lg h-14 px-8 bg-green-600 hover:bg-green-700 text-white shadow-md"
            onClick={() => {
              const finalExam = publishedQuizzes.find(q => q.sectionId === null);
              if (finalExam) router.push(`/dashboard/classes/${classId}/quiz/${finalExam.id}`);
            }}
          >
            Kerjakan Ujian Akhir
          </Button>
        </div>
      )}

      {/* Upload Material Modal */}
      <Dialog open={isUploadModalOpen} onOpenChange={setIsUploadModalOpen}>
        <DialogContent>
          <form onSubmit={handleUploadMaterial}>
            <DialogHeader>
              <DialogTitle>Upload Material</DialogTitle>
              <DialogDescription>Upload a PDF or MP4 video for this section.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Title</Label>
                <Input 
                  placeholder="e.g. Chapter 1 Slides" 
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="mt-2"
                  required
                />
              </div>
              <div>
                <Label>File</Label>
                <div 
                  className="mt-2 border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    className="hidden"
                    ref={fileInputRef}
                    accept=".pdf, .mp4"
                    onChange={(e) => {
                      if (e.target.files?.[0]) setUploadFile(e.target.files[0]);
                    }}
                  />
                  <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                  {uploadFile ? (
                    <span className="font-medium text-blue-600">{uploadFile.name}</span>
                  ) : (
                    <span className="text-slate-500">Click to select PDF or MP4</span>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isUploading || !uploadFile || !uploadTitle}>
                {isUploading ? "Uploading..." : "Upload"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AI Quiz Editor Modal */}
      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className="max-w-4xl h-[90vh] p-0 flex flex-col">
          <DialogHeader className="px-6 py-4 border-b">
            <DialogTitle>AI Quiz Generator</DialogTitle>
            <DialogDescription>Review and edit the AI-generated questions before publishing.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
            {generatedQuiz && (
              <QuizEditor
                quizId={generatedQuiz.quizId}
                initialQuestions={generatedQuiz.questions}
                onPublished={() => {
                  setIsEditorOpen(false);
                  fetchSections();
                  fetchClassData(); // Re-fetch to get finalExams if generated
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Results Modal */}
      <Dialog open={isResultsModalOpen} onOpenChange={setIsResultsModalOpen}>
        <DialogContent className="max-w-4xl p-0 flex flex-col max-h-[90vh]">
          <DialogHeader className="px-6 py-4 border-b bg-white rounded-t-lg">
            <DialogTitle>Quiz Results: {selectedQuizTitle}</DialogTitle>
            <DialogDescription>View all student scores for this assessment.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-0 bg-slate-50">
            <Table>
              <TableHeader className="bg-white sticky top-0 z-10 shadow-sm">
                <TableRow>
                  <TableHead className="font-semibold text-slate-600 pl-6">Student Name</TableHead>
                  <TableHead className="font-semibold text-slate-600">Date Taken</TableHead>
                  <TableHead className="font-semibold text-slate-600 text-right pr-6">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedQuizResults.length > 0 ? (
                  selectedQuizResults.map((result) => {
                    const isPassed = result.score >= 70;
                    return (
                      <TableRow key={result.id} className="hover:bg-white transition-colors">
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
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="h-32 text-center text-slate-500">
                      No students have taken this quiz yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
