"use client"

import { useCallback, useMemo, useState, useRef, useEffect } from "react"
import useSWR from "swr"
import { ChevronRight, FolderTree, Hash, PanelLeftClose, PanelLeftOpen, Search, SlidersHorizontal, Tag, X, TrendingUp, Star, Clock, ArrowUpDown } from "lucide-react"
import { courseApi } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { CourseCard } from "@/components/course-card"
import { Pagination } from "@/components/pagination"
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
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

type SearchMode = "keywords" | "tags"

const TAGS_PREVIEW = 12

const LEVELS = [
  { value: "BEGINNER", label: "Débutant" },
  { value: "INTERMEDIATE", label: "Intermédiaire" },
  { value: "ADVANCED", label: "Avancé" },
] as const

const SORT_OPTIONS = [
  { value: "popularity", label: "Popularité" },
  { value: "rating", label: "Meilleure note" },
  { value: "newest", label: "Plus récent" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
] as const

const PER_PAGE = 12

export default function CatalogPage() {
  const [serverPage, setServerPage] = useState(0)
  const { data: coursesData, isLoading } = useSWR(["public-courses", serverPage], () => courseApi.listPublicCourses(serverPage))
  const { data: recommended } = useSWR("recommended-courses", () => courseApi.getRecommendedCourses(), { revalidateOnFocus: false })
  const { data: categories } = useSWR("categories", () => courseApi.listCategories())
  const { data: subCategories } = useSWR("sub-categories", () => courseApi.listSubCategories())

  // Search mode: keywords vs tags
  const [mode, setMode] = useState<SearchMode>("keywords")
  const [keywords, setKeywords] = useState("")
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [showAllTags, setShowAllTags] = useState(false)
  const suggestRef = useRef<HTMLDivElement>(null)
  const suggestTimer = useRef<ReturnType<typeof setTimeout>>()

  // Category tree
  const [treeOpen, setTreeOpen] = useState(true)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null)

  // Advanced filters
  const [activeLevel, setActiveLevel] = useState<string | null>(null)
  const [priceFilter, setPriceFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState("popularity")
  const [filtersOpen, setFiltersOpen] = useState(false)

  const courses = coursesData?.content ?? []
  const totalPages = coursesData?.totalPages ?? 1

  // All distinct tags
  const allTags = useMemo(() => {
    const set = new Set<string>()
    for (const c of courses) (c.tags ?? []).forEach((t) => set.add(t))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [courses])

  const visibleTags = showAllTags ? allTags : allTags.slice(0, TAGS_PREVIEW)

  // Close suggestions on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  // Debounced autocomplete
  const handleKeywordChange = useCallback((value: string) => {
    setKeywords(value)
    if (suggestTimer.current) clearTimeout(suggestTimer.current)
    if (value.trim().length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    suggestTimer.current = setTimeout(async () => {
      try {
        const results = await courseApi.searchSuggestions(value.trim())
        setSuggestions(results)
        setShowSuggestions(results.length > 0)
      } catch {
        setSuggestions([])
      }
    }, 250)
  }, [])

  function pickSuggestion(s: string) {
    setKeywords(s)
    setShowSuggestions(false)
  }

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
    setActiveLevel(null)
    setPriceFilter("all")
    setSortBy("popularity")
  }

  // Compute min/max price
  const priceBounds = useMemo(() => {
    const prices = (courses ?? []).map((c) => c.price).filter((p) => p > 0)
    return {
      min: prices.length > 0 ? Math.min(...prices) : 0,
      max: prices.length > 0 ? Math.max(...prices) : 0,
    }
  }, [courses])

  // Client-side filtering + sorting
  const filtered = useMemo(() => {
    let result = [...(courses ?? [])]

    // Category / sub-category
    if (activeCategory) {
      result = result.filter((c) => c.categoryId === activeCategory)
    }
    if (activeSubCategory) {
      result = result.filter((c) => c.subCategoryId === activeSubCategory)
    }

    // Keywords
    if (mode === "keywords" && keywords.trim()) {
      const q = keywords.trim().toLowerCase()
      result = result.filter((c) => {
        const haystack = [c.title, c.description, c.teacher, ...(c.tags ?? [])].join(" ").toLowerCase()
        return haystack.includes(q)
      })
    }

    // Tags
    if (mode === "tags" && activeTags.length > 0) {
      result = result.filter((c) => {
        const ct = (c.tags ?? []).map((t) => t.toLowerCase())
        return activeTags.every((t) => ct.includes(t.toLowerCase()))
      })
    }

    // Level
    if (activeLevel) {
      result = result.filter((c) => c.level === activeLevel)
    }

    // Price
    if (priceFilter === "free") {
      result = result.filter((c) => c.price === 0)
    } else if (priceFilter === "paid") {
      result = result.filter((c) => c.price > 0)
    }

    // Sort
    result.sort((a, b) => {
      switch (sortBy) {
        case "rating": return (b.rating ?? 0) - (a.rating ?? 0)
        case "newest": return 0
        case "price-asc": return (a.price ?? 0) - (b.price ?? 0)
        case "price-desc": return (b.price ?? 0) - (a.price ?? 0)
        case "popularity":
        default:
          if (a.favorite && !b.favorite) return -1
          if (!a.favorite && b.favorite) return 1
          return (b.studentsCount ?? 0) - (a.studentsCount ?? 0)
      }
    })

    return result
  }, [courses, activeCategory, activeSubCategory, mode, keywords, activeTags, activeLevel, priceFilter, sortBy])

  const hasFilters = !!keywords.trim() || activeTags.length > 0 || !!activeCategory || !!activeSubCategory || !!activeLevel || priceFilter !== "all" || sortBy !== "popularity"

  const [filterPage, setFilterPage] = useState(0)
  const filterTotalPages = Math.ceil(filtered.length / PER_PAGE)
  const paginatedFiltered = filtered.slice(filterPage * PER_PAGE, (filterPage + 1) * PER_PAGE)

  function handleServerPageChange(newPage: number) {
    setServerPage(newPage)
    setFilterPage(0)
  }

  return (
    <div>
      <PageHeader title="Catalogue" description="Parcourez les cours, recherchez et naviguez par domaine." />

      {/* ===== RECOMMENDED SECTION ===== */}
      {!hasFilters && recommended && recommended.length > 0 && (
        <section className="mb-8">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Cours recommandés</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recommended.slice(0, 4).map((course) => (
              <CourseCard key={course.id} course={course} href={`/learner/courses/${course.id}`} enrollable favoriteable />
            ))}
          </div>
        </section>
      )}

      <div className={cn("grid gap-6", treeOpen && "lg:grid-cols-[16rem_1fr]")}>
        {/* Category tree sidebar */}
        {treeOpen ? (
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <Card className="overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FolderTree className="size-4 text-primary" /> Arborescence
                </CardTitle>
                <Button variant="ghost" size="icon" className="size-7 text-muted-foreground" onClick={() => setTreeOpen(false)} aria-label="Fermer l'arborescence">
                  <PanelLeftClose className="size-4" />
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 pt-3">
                <button type="button" onClick={() => selectCategory(null)} className={cn("rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-secondary", !activeCategory && "bg-primary/10 font-medium text-primary")}>
                  Tous les cours
                </button>
                {(categories ?? []).map((cat) => {
                  const subs = (subCategories ?? []).filter((s) => s.categoryId === cat.id)
                  const isActiveCat = activeCategory === cat.id
                  return (
                    <Collapsible key={cat.id}>
                      <div className="flex items-center">
                        <button type="button" onClick={() => selectCategory(cat.id)} className={cn("flex-1 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-secondary", isActiveCat && !activeSubCategory && "bg-primary/10 font-medium text-primary")}>
                          {cat.name}
                        </button>
                        {subs.length > 0 && (
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-7 shrink-0 [&[data-state=open]>svg]:rotate-90" aria-label={`Afficher les sous-catégories de ${cat.name}`}>
                              <ChevronRight className="size-4 transition-transform" />
                            </Button>
                          </CollapsibleTrigger>
                        )}
                      </div>
                      {subs.length > 0 && (
                        <CollapsibleContent className="ml-3 flex flex-col gap-0.5 border-l border-border pl-2">
                          {subs.map((sub) => (
                            <button key={sub.id} type="button" onClick={() => { setActiveCategory(cat.id); setActiveSubCategory(sub.id) }} className={cn("rounded-md px-2 py-1 text-left text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground", activeSubCategory === sub.id && "bg-primary/10 font-medium text-primary")}>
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

            {/* Quick filters sidebar card */}
            <Card className="mt-4 overflow-hidden">
              <CardHeader className="border-b pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <SlidersHorizontal className="size-4 text-primary" /> Filtres rapides
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 pt-4">
                {/* Level */}
                <div>
                  <Label className="text-xs font-medium text-muted-foreground">Niveau</Label>
                  <div className="mt-2 flex flex-col gap-1">
                    <button type="button" onClick={() => setActiveLevel(null)} className={cn("rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-secondary", !activeLevel && "bg-primary/10 font-medium text-primary")}>
                      Tous les niveaux
                    </button>
                    {LEVELS.map((l) => (
                      <button key={l.value} type="button" onClick={() => setActiveLevel(l.value)} className={cn("rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-secondary", activeLevel === l.value && "bg-primary/10 font-medium text-primary")}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                <Separator />
                {/* Price */}
                <div>
                  <Label className="text-xs font-medium text-muted-foreground">Prix</Label>
                  <div className="mt-2 flex flex-col gap-1">
                    {[
                      { value: "all", label: "Tous" },
                      { value: "free", label: "Gratuits" },
                      { value: "paid", label: "Payants" },
                    ].map((p) => (
                      <button key={p.value} type="button" onClick={() => setPriceFilter(p.value)} className={cn("rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-secondary", priceFilter === p.value && "bg-primary/10 font-medium text-primary")}>
                        {p.label}
                        {p.value === "paid" && priceBounds.max > 0 && ` (≤ ${priceBounds.max.toFixed(0)} €)`}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>
        ) : null}

        {/* Main content */}
        <div className="flex flex-col gap-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            {!treeOpen && (
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setTreeOpen(true)}>
                <PanelLeftOpen className="size-4" /> Arborescence
              </Button>
            )}
            <Tabs value={mode} onValueChange={(v) => setMode(v as SearchMode)}>
              <TabsList>
                <TabsTrigger value="keywords"><Hash className="size-4" /> Par mots-clés</TabsTrigger>
                <TabsTrigger value="tags"><Tag className="size-4" /> Par tags</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Sort */}
            <div className="ml-auto flex items-center gap-2">
              <ArrowUpDown className="size-4 text-muted-foreground" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
                aria-label="Trier par"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Search input */}
          {mode === "keywords" ? (
            <div className="relative" ref={suggestRef}>
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher par titre, description, formateur..."
                value={keywords}
                onChange={(e) => handleKeywordChange(e.target.value)}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true) }}
                className="pl-9"
                aria-label="Rechercher un cours par mots-clés"
              />
              {showSuggestions && (
                <Card className="absolute left-0 right-0 top-full z-50 mt-1 shadow-lg">
                  <CardContent className="flex flex-col gap-1 py-2">
                    {suggestions.map((s) => (
                      <button key={s} type="button" onClick={() => pickSuggestion(s)} className="rounded-md px-3 py-1.5 text-left text-sm transition-colors hover:bg-secondary">
                        {s}
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col gap-3 py-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium"><Tag className="size-4 text-primary" /> Filtrer par tags</span>
                  {activeTags.length > 0 && (
                    <button type="button" onClick={() => setActiveTags([])} className="text-xs text-muted-foreground hover:text-foreground">Tout effacer ({activeTags.length})</button>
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
                            <Badge variant={active ? "default" : "outline"} className={cn("cursor-pointer gap-1 rounded-full px-3 py-1 text-xs transition-colors", !active && "hover:border-primary/40 hover:bg-secondary")}>
                              {active && <X className="size-3" />}
                              {tag}
                            </Badge>
                          </button>
                        )
                      })}
                    </div>
                    {allTags.length > TAGS_PREVIEW && (
                      <button type="button" onClick={() => setShowAllTags((v) => !v)} className="self-start text-xs font-medium text-primary hover:underline">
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
              {activeLevel && <Badge variant="secondary">{LEVELS.find((l) => l.value === activeLevel)?.label}</Badge>}
              {priceFilter !== "all" && <Badge variant="secondary">{priceFilter === "free" ? "Gratuit" : "Payant"}</Badge>}
              {activeTags.map((t) => (
                <Badge key={t} variant="secondary" className="gap-1">
                  {t}
                  <button type="button" onClick={() => toggleTag(t)} aria-label={`Retirer ${t}`}><X className="size-3" /></button>
                </Badge>
              ))}
              <Button variant="ghost" size="sm" className="h-7 gap-1" onClick={resetAll}><X className="size-3" /> Réinitialiser</Button>
            </div>
          )}

          {/* Results */}
          {isLoading ? (
            <div className="flex justify-center py-20"><Spinner className="size-6 text-primary" /></div>
          ) : filtered.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Aucun cours trouvé</EmptyTitle>
                <EmptyDescription>Essayez d&apos;ajuster votre recherche, vos tags ou votre catégorie.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div className={cn("grid gap-4 sm:grid-cols-2", treeOpen ? "xl:grid-cols-3" : "lg:grid-cols-3 2xl:grid-cols-4")}>
                {paginatedFiltered.map((course) => (
                  <CourseCard key={course.id} course={course} href={`/learner/courses/${course.id}`} enrollable favoriteable />
                ))}
              </div>
              {hasFilters ? (
                <Pagination page={filterPage} totalPages={filterTotalPages} onPageChange={setFilterPage} />
              ) : (
                <Pagination page={serverPage} totalPages={totalPages} onPageChange={handleServerPageChange} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
