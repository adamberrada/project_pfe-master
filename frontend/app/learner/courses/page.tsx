"use client"

import { useState } from "react"
import useSWR from "swr"
import Link from "next/link"
import { courseApi } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { CourseCard } from "@/components/course-card"
import { Pagination } from "@/components/pagination"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { useAuth } from "@/components/auth-provider"

export default function MyCoursesPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const { data, isLoading } = useSWR(["learner-courses", user?.id, page], () => courseApi.listEnrolledCourses(page))
  const courses = data?.content ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <div>
      <PageHeader title="Mes cours" description="Les cours auxquels vous êtes inscrit." />

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner className="size-6 text-primary" />
        </div>
      ) : courses.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Aucun cours pour le moment</EmptyTitle>
            <EmptyDescription>Parcourez le catalogue pour vous inscrire à un cours.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/learner/catalog">Explorer le catalogue</Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses
              .sort((a, b) => {
                if (a.favorite && !b.favorite) return -1
                if (!a.favorite && b.favorite) return 1
                return 0
              })
              .map((course) => (
                <CourseCard key={course.id} course={course} href={`/learner/courses/${course.id}`} favoriteable showUnenroll />
              ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
