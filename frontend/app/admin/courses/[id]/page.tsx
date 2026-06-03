"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import useSWR, { mutate as globalMutate } from "swr"
import { ArrowLeft, Check, Eye, Pencil, X } from "lucide-react"
import { toast } from "sonner"
import { courseApi, type CourseStatus } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { CourseLearnerPreview } from "@/components/course-learner-preview"
import { CourseContentEditor } from "@/components/course-content-editor"

const statusVariant: Record<CourseStatus, "default" | "secondary" | "outline" | "destructive"> = {
  PUBLISHED: "default",
  SUBMITTED: "secondary",
  DRAFT: "outline",
  ARCHIVED: "outline",
  REJECTED: "destructive",
}

const statusLabels: Record<CourseStatus, string> = {
  PUBLISHED: "Publié",
  SUBMITTED: "En attente de validation",
  DRAFT: "Brouillon",
  ARCHIVED: "Archivé",
  REJECTED: "Rejeté",
}

export default function AdminCourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: course, isLoading, mutate } = useSWR(["admin-course", id], () => courseApi.getAdminCourse(id))

  const [tab, setTab] = useState("preview")
  const [busy, setBusy] = useState(false)
  const [rejectReason, setRejectReason] = useState("")

  function refreshAll() {
    mutate()
    globalMutate("admin-courses")
    globalMutate(["admin-course-preview", id])
  }

  async function approve() {
    setBusy(true)
    try {
      await courseApi.approveCourse(id)
      toast.success("Modifications acceptées — le cours est publié")
      refreshAll()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function reject() {
    setBusy(true)
    try {
      await courseApi.rejectCourse(id, rejectReason)
      toast.success("Modifications refusées — cours rejeté")
      setRejectReason("")
      refreshAll()
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  if (isLoading || !course) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  const isPending = course.status === "SUBMITTED"

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push("/admin/courses")}>
          <ArrowLeft className="size-4" /> Retour aux cours
        </Button>
        <Badge variant={statusVariant[course.status]}>{statusLabels[course.status]}</Badge>
      </div>

      {/* Approval banner: review the modified content, then accept or reject */}
      {isPending && (
        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">Modifications en attente de validation</p>
              <p className="text-sm text-muted-foreground">
                {`Consultez le contenu modifié par ${course.teacher}, puis acceptez ou refusez la publication.`}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button onClick={approve} disabled={busy}>
                {busy && <Spinner className="size-4" />}
                <Check className="size-4" /> Accepter et publier
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" disabled={busy} className="text-destructive">
                    <X className="size-4" /> Refuser
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Refuser les modifications ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Le cours sera renvoyé en brouillon à l&apos;enseignant. Vous pouvez préciser un motif.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Textarea
                    placeholder="Motif du refus (optionnel) : ex. contenu incomplet, vidéo manquante…"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction onClick={reject} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Confirmer le refus
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="preview">
            <Eye className="size-4" /> Aperçu (apprenant)
          </TabsTrigger>
          <TabsTrigger value="edit">
            <Pencil className="size-4" /> Modifier (enseignant)
          </TabsTrigger>
        </TabsList>
        <TabsContent value="preview" className="mt-4">
          <CourseLearnerPreview courseId={id} />
        </TabsContent>
        <TabsContent value="edit" className="mt-4">
          <CourseContentEditor courseId={id} scope="admin" />
        </TabsContent>
      </Tabs>
    </div>
  )
}
