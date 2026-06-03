"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { courseApi, type Category, type SubCategory } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function AdminCategoriesPage() {
  const categories = useSWR("admin-categories", () => courseApi.listAdminCategories())
  const subCategories = useSWR("admin-subcategories", () => courseApi.listAdminSubCategories())

  const [catName, setCatName] = useState("")
  const [catDesc, setCatDesc] = useState("")
  const [subName, setSubName] = useState("")
  const [subCatId, setSubCatId] = useState("")
  const [search, setSearch] = useState("")

  // Edit dialogs
  const [editCat, setEditCat] = useState<Category | null>(null)
  const [editSub, setEditSub] = useState<SubCategory | null>(null)

  // Pagination
  const [catPage, setCatPage] = useState(1)
  const [subPage, setSubPage] = useState(1)
  const perPage = 10

  const q = search.trim().toLowerCase()
  const filteredCats = useMemo(
    () => (categories.data ?? []).filter((c) => !q || c.name.toLowerCase().includes(q)),
    [categories.data, q],
  )
  const filteredSubs = useMemo(
    () => (subCategories.data ?? []).filter((s) => !q || s.name.toLowerCase().includes(q)),
    [subCategories.data, q],
  )

  // Reset pages when search changes
  useMemo(() => { setCatPage(1); setSubPage(1) }, [q])

  const catTotalPages = Math.ceil(filteredCats.length / perPage)
  const subTotalPages = Math.ceil(filteredSubs.length / perPage)
  const paginatedCats = filteredCats.slice((catPage - 1) * perPage, catPage * perPage)
  const paginatedSubs = filteredSubs.slice((subPage - 1) * perPage, subPage * perPage)

  async function addCategory(e: React.FormEvent) {
    e.preventDefault()
    if (!catName.trim()) return
    await courseApi.createCategory({ name: catName, description: catDesc })
    toast.success("Catégorie créée")
    setCatName("")
    setCatDesc("")
    categories.mutate()
  }

  async function saveEditCat() {
    if (!editCat || !editCat.name.trim()) return
    await courseApi.updateCategory(editCat.id, { name: editCat.name, description: editCat.description })
    toast.success("Catégorie modifiée")
    setEditCat(null)
    categories.mutate()
  }

  async function deleteCategory(id: string) {
    await courseApi.deleteCategory(id)
    toast.success("Catégorie supprimée")
    categories.mutate()
  }

  async function addSubCategory(e: React.FormEvent) {
    e.preventDefault()
    if (!subName.trim() || !subCatId) return
    await courseApi.createSubCategory({ name: subName, categoryId: subCatId })
    toast.success("Sous-catégorie créée")
    setSubName("")
    subCategories.mutate()
  }

  async function saveEditSub() {
    if (!editSub || !editSub.name.trim()) return
    await courseApi.updateSubCategory(editSub.id, { name: editSub.name, categoryId: editSub.categoryId })
    toast.success("Sous-catégorie modifiée")
    setEditSub(null)
    subCategories.mutate()
  }

  async function deleteSubCategory(id: string) {
    await courseApi.deleteSubCategory(id)
    toast.success("Sous-catégorie supprimée")
    subCategories.mutate()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catégories"
        description="Gérez les catégories et sous-catégories de cours."
        action={
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Catégories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addCategory} className="space-y-3 rounded-lg border border-border p-4">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Nom</Label>
                <Input id="cat-name" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Développement web" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Description</Label>
                <Input id="cat-desc" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Optionnel" />
              </div>
              <Button type="submit" size="sm">
                <Plus className="size-4" />
                Ajouter
              </Button>
            </form>

            {categories.isLoading ? (
              <Spinner className="size-5 text-primary" />
            ) : paginatedCats.length > 0 ? (
              <>
              <ul className="divide-y divide-border">
                {paginatedCats.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      {c.description && <p className="truncate text-xs text-muted-foreground">{c.description}</p>}
                    </div>
                    <div className="flex shrink-0">
                      <Button size="icon" variant="ghost" onClick={() => setEditCat({ ...c })} aria-label="Modifier">
                        <Pencil className="size-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteCategory(c.id)} aria-label="Supprimer">
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              {filteredCats.length > 0 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs text-muted-foreground">{filteredCats.length} total</p>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" disabled={catPage === 1} onClick={() => setCatPage((p) => p - 1)}>
                      <ChevronLeft className="size-4" />
                    </Button>
                    <span className="text-xs text-muted-foreground">{catPage}/{catTotalPages}</span>
                    <Button size="icon" variant="ghost" disabled={catPage === catTotalPages} onClick={() => setCatPage((p) => p + 1)}>
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
              </>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">Aucune catégorie.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sous-catégories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addSubCategory} className="space-y-3 rounded-lg border border-border p-4">
              <div className="space-y-1.5">
                <Label htmlFor="sub-name">Nom</Label>
                <Input id="sub-name" value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="React" />
              </div>
              <div className="space-y-1.5">
                <Label>Catégorie parente</Label>
                <Select value={subCatId} onValueChange={setSubCatId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir une catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.data?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" size="sm">
                <Plus className="size-4" />
                Ajouter
              </Button>
            </form>

            {subCategories.isLoading ? (
              <Spinner className="size-5 text-primary" />
            ) : paginatedSubs.length > 0 ? (
              <>
              <ul className="divide-y divide-border">
                {paginatedSubs.map((s) => {
                  const parent = categories.data?.find((c) => c.id === s.categoryId)
                  return (
                    <li key={s.id} className="flex items-center justify-between gap-2 py-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-sm font-medium">{s.name}</p>
                        {parent && <Badge variant="outline">{parent.name}</Badge>}
                      </div>
                      <div className="flex shrink-0">
                        <Button size="icon" variant="ghost" onClick={() => setEditSub({ ...s })} aria-label="Modifier">
                          <Pencil className="size-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteSubCategory(s.id)} aria-label="Supprimer">
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
              {filteredSubs.length > 0 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs text-muted-foreground">{filteredSubs.length} total</p>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" disabled={subPage === 1} onClick={() => setSubPage((p) => p - 1)}>
                      <ChevronLeft className="size-4" />
                    </Button>
                    <span className="text-xs text-muted-foreground">{subPage}/{subTotalPages}</span>
                    <Button size="icon" variant="ghost" disabled={subPage === subTotalPages} onClick={() => setSubPage((p) => p + 1)}>
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
              </>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">Aucune sous-catégorie.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit category dialog */}
      <Dialog open={!!editCat} onOpenChange={(o) => !o && setEditCat(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier la catégorie</DialogTitle>
            <DialogDescription>Mettez à jour le nom et la description.</DialogDescription>
          </DialogHeader>
          {editCat && (
            <div className="flex flex-col gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-cat-name">Nom</Label>
                <Input id="edit-cat-name" value={editCat.name} onChange={(e) => setEditCat({ ...editCat, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-cat-desc">Description</Label>
                <Input id="edit-cat-desc" value={editCat.description ?? ""} onChange={(e) => setEditCat({ ...editCat, description: e.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCat(null)}>Annuler</Button>
            <Button onClick={saveEditCat}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit sub-category dialog */}
      <Dialog open={!!editSub} onOpenChange={(o) => !o && setEditSub(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier la sous-catégorie</DialogTitle>
            <DialogDescription>Mettez à jour le nom et la catégorie parente.</DialogDescription>
          </DialogHeader>
          {editSub && (
            <div className="flex flex-col gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-sub-name">Nom</Label>
                <Input id="edit-sub-name" value={editSub.name} onChange={(e) => setEditSub({ ...editSub, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Catégorie parente</Label>
                <Select value={editSub.categoryId} onValueChange={(v) => setEditSub({ ...editSub, categoryId: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.data?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSub(null)}>Annuler</Button>
            <Button onClick={saveEditSub}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
