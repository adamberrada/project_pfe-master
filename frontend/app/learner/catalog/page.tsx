"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { ChevronRight, FolderTree, Hash, PanelLeftClose, PanelLeftOpen, Search, Tag, X } from "lucide-react"
import { courseApi } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { CourseCard } from "@/components/course-card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { cn } from "@/lib/utils"

type SearchMode = "keywords" | "tags"

const TAGS_PREVIEW = 12

export default function CatalogPage() {
  const { data: courses, isLoading } = useSWR("public-courses", () => courseApi.listPublicCourses())
  const { data: categories } = useSWR("categories", () => courseApi.listCategories())
  const { data: subCategories } = useSWR("sub-categories", () => courseApi.listSubCategories())

  // Rechercher un cours : par mots-clés OU par tags
  const [mode, setMode] = useState<SearchMode>("keywords")
  const [keywords, setKeywords] = useState("")
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [showAllTags, setShowAllTags] = useState(false)

  // Naviguer dans l'arborescence : catégorie -> sous-catégorie
  const [treeOpen, setTreeOpen] = useState(true)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null)

  // All distinct tags across the catalog (for "Rechercher par tags").
  const allTags = useMemo(() => {
    const set = new Set<string>()
    for (const c of courses ?? []) (c.tags ?? []).forEach((t) => set.add(t))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [courses])

  const visibleTags = showAllTags ? allTags : allTags.slice(0, TAGS_PREVIEW)

  function toggleTag(tag: string) {
    setActiveTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  function selectCategory(catId: string | null) {
    setActiveCategory(catId)
    setActiveSubCategory(null)
  }

  function resetAll() {
    setKeywords("")
    setActiveTags([])
    setActiveCategory(null)
    setActiveSubCategory(null)
  }

  const filtered = (courses ?? []).filter((course) => {
    if (activeCategory && course.categoryId !== activeCategory) return false
    if (activeSubCategory && course.subCategoryId !== activeSubCategory) return false

    if (mode === "keywords" && keywords.trim()) {
      const q = keywords.trim().toLowerCase()
      const haystack = [course.title, course.description, course.teacher, ...(course.tags ?? [])]
        .join(" ")
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    if (mode === "tags" && activeTags.length > 0) {
      const courseTags = (course.tags ?? []).map((t) => t.toLowerCase())
      const matchesEvery = activeTags.every((t) => courseTags.includes(t.toLowerCase()))
      if (!matchesEvery) return false
    }
    return true
  })

  const hasFilters =
    !!keywords.trim() || activeTags.length > 0 || !!activeCategory || !!activeSubCategory

  return (
    <div>
      <PageHeader title="Catalogue" description="Parcourez les cours, recherchez et naviguez par domaine." />

      <div className={cn("grid gap-6", treeOpen && "lg:grid-cols-[16rem_1fr]")}>
        {/* Naviguer dans l'arborescence */}
        {treeOpen ? (
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <Card className="overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FolderTree className="size-4 text-primary" /> Arborescence
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-muted-foreground"
                  onClick={() => setTreeOpen(false)}
                  aria-label="Fermer l'arborescence"
                >
                  <PanelLeftClose className="size-4" />
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 pt-3">
                <button
                  type="button"
                  onClick={() => selectCategory(null)}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-secondary",
                    !activeCategory && "bg-primary/10 font-medium text-primary",
                  )}
                >
                  Tous les cours
                </button>
                {(categories ?? []).map((cat) => {
                  const subs = (subCategories ?? []).filter((s) => s.categoryId === cat.id)
                  const isActiveCat = activeCategory === cat.id
                  return (
                    <Collapsible key={cat.id}>
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => selectCategory(cat.id)}
                          className={cn(
                            "flex-1 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-secondary",
                            isActiveCat && !activeSubCategory && "bg-primary/10 font-medium text-primary",
                          )}
                        >
                          {cat.name}
                        </button>
                        {subs.length > 0 && (
                          <CollapsibleTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-7 shrink-0 [&[data-state=open]>svg]:rotate-90"
                              aria-label={`Afficher les sous-catégories de ${cat.name}`}
                            >
                              <ChevronRight className="size-4 transition-transform" />
                            </Button>
                          </CollapsibleTrigger>
                        )}
                      </div>
                      {subs.length > 0 && (
                        <CollapsibleContent className="ml-3 flex flex-col gap-0.5 border-l border-border pl-2">
                          {subs.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                setActiveCategory(cat.id)
                                setActiveSubCategory(sub.id)
                              }}
                              className={cn(
                                "rounded-md px-2 py-1 text-left text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                                activeSubCategory === sub.id && "bg-primary/10 font-medium text-primary",
                              )}
                            >
                              {sub.name}
                            </button>
                          ))}
                        </CollapsibleContent>
                      )}
                    </Collapsible>
                  )
                })}
              </CardContent>
            </Card>
          </aside>
        ) : null}

        {/* Recherche + résultats */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {!treeOpen && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setTreeOpen(true)}>
                <PanelLeftOpen className="size-4" /> Arborescence
              </Button>
            )}
            <Tabs value={mode} onValueChange={(v) => setMode(v as SearchMode)}>
              <TabsList>
                <TabsTrigger value="keywords">
                  <Hash className="size-4" /> Par mots-clés
                </TabsTrigger>
                <TabsTrigger value="tags">
                  <Tag className="size-4" /> Par tags
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {mode === "keywords" ? (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher par titre, description, formateur..."
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="pl-9"
                aria-label="Rechercher un cours par mots-clés"
              />
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col gap-3 py-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Tag className="size-4 text-primary" /> Filtrer par tags
                  </span>
                  {activeTags.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTags([])}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Tout effacer ({activeTags.length})
                    </button>
                  )}
                </div>
                {allTags.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun tag disponible.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {visibleTags.map((tag) => {
                        const active = activeTags.includes(tag)
                        return (
                          <button key={tag} type="button" onClick={() => toggleTag(tag)} aria-pressed={active}>
                            <Badge
                              variant={active ? "default" : "outline"}
                              className={cn(
                                "cursor-pointer gap-1 rounded-full px-3 py-1 text-xs transition-colors",
                                !active && "hover:border-primary/40 hover:bg-secondary",
                              )}
                            >
                              {active && <X className="size-3" />}
                              {tag}
                            </Badge>
                          </button>
                        )
                      })}
                    </div>
                    {allTags.length > TAGS_PREVIEW && (
                      <button
                        type="button"
                        onClick={() => setShowAllTags((v) => !v)}
                        className="self-start text-xs font-medium text-primary hover:underline"
                      >
                        {showAllTags ? "Voir moins de tags" : `Voir tous les tags (${allTags.length})`}
                      </button>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Active filters summary */}
          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{filtered.length} résultat(s)</span>
              {activeCategory && (
                <Badge variant="secondary" className="gap-1">
                  {categories?.find((c) => c.id === activeCategory)?.name}
                  {activeSubCategory && ` › ${subCategories?.find((s) => s.id === activeSubCategory)?.name}`}
                </Badge>
              )}
              {activeTags.map((t) => (
                <Badge key={t} variant="secondary" className="gap-1">
                  {t}
                  <button type="button" onClick={() => toggleTag(t)} aria-label={`Retirer ${t}`}>
                    <X className="size-3" />
                  </button>
                </Badge>
              ))}
              <Button variant="ghost" size="sm" className="h-7 gap-1" onClick={resetAll}>
                <X className="size-3" /> Réinitialiser
              </Button>
            </div>
          )}

          {isLoading ? (
            <div className="flex justify-center py-20">
              <Spinner className="size-6 text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Aucun cours trouvé</EmptyTitle>
                <EmptyDescription>Essayez d&apos;ajuster votre recherche, vos tags ou votre catégorie.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className={cn("grid gap-4 sm:grid-cols-2", treeOpen ? "xl:grid-cols-3" : "lg:grid-cols-3 2xl:grid-cols-4")}>
              {filtered
                .sort((a, b) => {
                  if (a.favorite && !b.favorite) return -1
                  if (!a.favorite && b.favorite) return 1
                  return 0
                })
                .map((course) => (
                  <CourseCard key={course.id} course={course} href={`/learner/courses/${course.id}`} enrollable favoriteable />
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
