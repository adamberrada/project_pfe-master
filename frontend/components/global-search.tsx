"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { courseApi } from "@/lib/api"

export function GlobalSearch() {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<any[]>([])
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (query.length < 2) { setResults([]); return }
    const timer = setTimeout(async () => {
      try {
        const courses = await courseApi.searchCourses(query)
        setResults(courses)
        setOpen(true)
      } catch { setResults([]) }
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search courses..."
        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      {open && results.length > 0 && (
        <div className="absolute top-full mt-1 w-full bg-white rounded-lg shadow-lg border max-h-80 overflow-y-auto z-50">
          {results.map((course: any) => (
            <button
              key={course.id}
              className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b last:border-0"
              onClick={() => { router.push(`/courses/${course.id}`); setOpen(false) }}
            >
              <p className="font-medium text-gray-900">{course.title}</p>
              <p className="text-sm text-gray-500 truncate">{course.description}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
