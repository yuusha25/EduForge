"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { Plus, Users, Search } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ClassType {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  _count: {
    members: number;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [userRole, setUserRole] = useState<"GURU" | "SISWA" | null>(null);
  const [classes, setClasses] = useState<ClassType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // GURU specific
  const [newClassName, setNewClassName] = useState("");
  const [newClassDesc, setNewClassDesc] = useState("");
  
  // SISWA specific
  const [joinClassId, setJoinClassId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setUserRole(user.role);
      } catch (e) {}
    }
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const response = await api.get("/class/my");
      setClasses(response.data.data);
    } catch (error) {
      toast.error("Failed to fetch classes");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/class/create", {
        name: newClassName,
        description: newClassDesc,
      });
      toast.success("Class created successfully");
      setIsModalOpen(false);
      setNewClassName("");
      setNewClassDesc("");
      fetchClasses();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to create class");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/class/join", { classId: joinClassId });
      toast.success("Successfully joined the class");
      setIsModalOpen(false);
      setJoinClassId("");
      fetchClasses();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to join class");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            {userRole === "SISWA" ? "My Classes" : "Classes"}
          </h2>
          <p className="text-muted-foreground">
            {userRole === "SISWA" 
              ? "View classes you've joined and take exams." 
              : "Manage your classes, students, and generate AI quizzes."}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {userRole && (
            <>
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                {userRole === "SISWA" ? "Join Class" : "Create Class"}
              </Button>
              <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                {userRole === "GURU" ? (
                  <form onSubmit={handleCreateClass}>
                    <DialogHeader>
                      <DialogTitle>Create new class</DialogTitle>
                      <DialogDescription>
                        Add a new class to your dashboard. Students can join later using the Class ID.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Name</Label>
                        <Input
                          id="name"
                          placeholder="e.g. Mathematics 101"
                          className="col-span-3"
                          value={newClassName}
                          onChange={(e) => setNewClassName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="description" className="text-right">Description</Label>
                        <Input
                          id="description"
                          placeholder="Optional description"
                          className="col-span-3"
                          value={newClassDesc}
                          onChange={(e) => setNewClassDesc(e.target.value)}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Saving..." : "Save Class"}
                      </Button>
                    </DialogFooter>
                  </form>
                ) : (
                  <form onSubmit={handleJoinClass}>
                    <DialogHeader>
                      <DialogTitle>Join a class</DialogTitle>
                      <DialogDescription>
                        Enter the Class ID provided by your teacher to join.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="classId" className="text-right">Class ID</Label>
                        <Input
                          id="classId"
                          placeholder="e.g. 123e4567-e89b-12d3..."
                          className="col-span-3"
                          value={joinClassId}
                          onChange={(e) => setJoinClassId(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Joining..." : "Join Class"}
                      </Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search classes..."
            className="pl-8 bg-white"
          />
        </div>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Class Name</TableHead>
              <TableHead className="w-[300px]">Description</TableHead>
              {userRole === "GURU" && <TableHead>Students</TableHead>}
              {userRole === "SISWA" && <TableHead>Teacher</TableHead>}
              <TableHead>Joined / Created</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center h-24">
                  Loading classes...
                </TableCell>
              </TableRow>
            ) : classes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                  No classes found. {userRole === "SISWA" ? "Join" : "Create"} one to get started.
                </TableCell>
              </TableRow>
            ) : (
              classes.map((c: any) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-muted-foreground truncate max-w-[300px]">
                    {c.description || "-"}
                  </TableCell>
                  {userRole === "GURU" && (
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span>{c._count?.members || 0}</span>
                      </div>
                    </TableCell>
                  )}
                  {userRole === "SISWA" && (
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span>{c.teacher?.name || "-"}</span>
                      </div>
                    </TableCell>
                  )}
                  <TableCell>
                    {format(new Date(c.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/dashboard/classes/${c.id}`} className={buttonVariants()}>
                      {userRole === "SISWA" ? "Enter Class" : "Manage"}
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
