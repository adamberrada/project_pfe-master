"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Camera, Globe, KeyRound, Languages, Link2, Trash2, UserRound } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import { userApi, type SocialLinks } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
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

const LANGUAGES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
]

export default function TeacherProfilePage() {
  const { user, updateUser, logout } = useAuth()
  const router = useRouter()

  // Profile fields
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [bio, setBio] = useState("")
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Preferences
  const [language, setLanguage] = useState("fr")

  // Socials
  const [socials, setSocials] = useState<SocialLinks>({})

  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name)
      setEmail(user.email)
      setBio(user.bio ?? "")
      setAvatarUrl(user.avatarUrl)
      setLanguage(user.language ?? "fr")
      setSocials(user.socials ?? {})
    }
  }, [user])

  if (!user) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  const initials = user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()

  function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez choisir un fichier image")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("L'image ne doit pas dépasser 2 Mo")
      return
    }
    const reader = new FileReader()
    reader.onload = () => setAvatarUrl(reader.result as string)
    reader.readAsDataURL(file)
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const updated = await userApi.updateProfile({ name, email, bio, avatarUrl })
      updateUser(updated)
      toast.success("Profil mis à jour")
    } catch {
      toast.error("Mise à jour impossible")
    } finally {
      setBusy(false)
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error("Le mot de passe doit faire au moins 6 caractères")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas")
      return
    }
    setBusy(true)
    try {
      await userApi.changePassword({ currentPassword, newPassword })
      toast.success("Mot de passe modifié")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch {
      toast.error("Modification impossible")
    } finally {
      setBusy(false)
    }
  }

  async function saveLanguage() {
    setBusy(true)
    try {
      const updated = await userApi.setLanguage(language)
      updateUser(updated)
      toast.success("Langue enregistrée")
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function saveSocials(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const updated = await userApi.updateSocials(socials)
      updateUser(updated)
      toast.success("Réseaux sociaux mis à jour")
    } catch {
      toast.error("Action impossible")
    } finally {
      setBusy(false)
    }
  }

  async function deleteAccount() {
    setBusy(true)
    try {
      await userApi.deleteAccount()
      toast.success("Compte supprimé")
      await logout()
      router.replace("/login")
    } catch {
      toast.error("Suppression impossible")
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profil & paramètres" description="Gérez vos informations personnelles, votre sécurité et vos préférences." />

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><UserRound className="size-4" /> Profil</TabsTrigger>
          <TabsTrigger value="security"><KeyRound className="size-4" /> Sécurité</TabsTrigger>
          <TabsTrigger value="preferences"><Languages className="size-4" /> Préférences</TabsTrigger>
          <TabsTrigger value="socials"><Link2 className="size-4" /> Réseaux</TabsTrigger>
          <TabsTrigger value="account"><Trash2 className="size-4" /> Compte</TabsTrigger>
        </TabsList>

        {/* Profil */}
        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Informations personnelles</CardTitle>
              <CardDescription>Consultez et modifiez votre profil public.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="group relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label="Changer la photo de profil"
                  >
                    <Avatar className="size-16">
                      {avatarUrl ? <AvatarImage src={avatarUrl || "/placeholder.svg"} alt={user.name} /> : null}
                      <AvatarFallback className="bg-secondary text-lg">{initials}</AvatarFallback>
                    </Avatar>
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/50 text-background opacity-0 transition-opacity group-hover:opacity-100">
                      <Camera className="size-5" />
                    </span>
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onAvatarChange}
                  />
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">Enseignant</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Camera className="size-4" /> Changer la photo
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">Nom complet</Label>
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">Adresse e-mail</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bio">Biographie</Label>
                  <Textarea id="bio" rows={4} placeholder="Parlez de votre expertise..." value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} Enregistrer
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sécurité */}
        <TabsContent value="security" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Mot de passe</CardTitle>
              <CardDescription>Choisissez un mot de passe robuste d&apos;au moins 6 caractères.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={changePassword} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="current">Mot de passe actuel</Label>
                  <Input id="current" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="new">Nouveau mot de passe</Label>
                  <Input id="new" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="confirm">Confirmer le mot de passe</Label>
                  <Input id="confirm" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} Changer le mot de passe
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Préférences */}
        <TabsContent value="preferences" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Langue de l&apos;interface</CardTitle>
              <CardDescription>Choisissez la langue d&apos;affichage de la plateforme.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:max-w-xs">
                <Label htmlFor="language" className="flex items-center gap-2"><Globe className="size-4" /> Langue</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="self-start" disabled={busy} onClick={saveLanguage}>
                {busy && <Spinner className="size-4" />} Enregistrer
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Réseaux sociaux */}
        <TabsContent value="socials" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Réseaux sociaux</CardTitle>
              <CardDescription>Ajoutez vos liens pour que les apprenants vous suivent.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSocials} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="website">Site web</Label>
                  <Input id="website" placeholder="https://..." value={socials.website ?? ""} onChange={(e) => setSocials((s) => ({ ...s, website: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="linkedin">LinkedIn</Label>
                  <Input id="linkedin" placeholder="https://linkedin.com/in/..." value={socials.linkedin ?? ""} onChange={(e) => setSocials((s) => ({ ...s, linkedin: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="twitter">Twitter / X</Label>
                  <Input id="twitter" placeholder="https://x.com/..." value={socials.twitter ?? ""} onChange={(e) => setSocials((s) => ({ ...s, twitter: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="github">GitHub</Label>
                  <Input id="github" placeholder="https://github.com/..." value={socials.github ?? ""} onChange={(e) => setSocials((s) => ({ ...s, github: e.target.value }))} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} Enregistrer
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compte */}
        <TabsContent value="account" className="mt-4">
          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Supprimer le compte</CardTitle>
              <CardDescription>Cette action est irréversible. Toutes vos données seront définitivement effacées.</CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={busy}>
                    <Trash2 className="size-4" /> Supprimer mon compte
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Votre compte et l&apos;ensemble de vos cours seront supprimés définitivement. Cette action ne peut pas être annulée.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction onClick={deleteAccount} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Supprimer définitivement
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
