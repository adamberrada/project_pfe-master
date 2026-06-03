"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { BadgeCheck, Camera, Globe, KeyRound, Languages, Link2, Mail, Phone, ShieldCheck, Smartphone, Trash2, UserRound, Key } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import { userApi } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const LANGUAGES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
]

type VerifyKind = "email" | "phone" | null

export default function LearnerProfilePage() {
  const { user, updateUser, logout } = useAuth()
  const router = useRouter()

  // Profile fields
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [bio, setBio] = useState("")
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Preferences
  const [language, setLanguage] = useState("fr")

  // Social links
  const [socialWebsite, setSocialWebsite] = useState("")
  const [socialLinkedin, setSocialLinkedin] = useState("")
  const [socialTwitter, setSocialTwitter] = useState("")
  const [socialGithub, setSocialGithub] = useState("")

  // Verification dialog
  const [verifyKind, setVerifyKind] = useState<VerifyKind>(null)
  const [code, setCode] = useState("")

  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name)
      setEmail(user.email)
      setPhone(user.phone ?? "")
      setBio(user.bio ?? "")
      setAvatarUrl(user.avatarUrl)
      setLanguage(user.language ?? "fr")
      setSocialWebsite(user.socials?.website ?? "")
      setSocialLinkedin(user.socials?.linkedin ?? "")
      setSocialTwitter(user.socials?.twitter ?? "")
      setSocialGithub(user.socials?.github ?? "")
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
      const updated = await userApi.updateProfile({ name, email, phone, bio, avatarUrl })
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

  async function startVerification(kind: "email" | "phone") {
    setBusy(true)
    try {
      if (kind === "email") {
        await userApi.requestEmailVerification()
      } else {
        if (!phone) {
          toast.error("Ajoutez d'abord un numéro de téléphone dans votre profil")
          setBusy(false)
          return
        }
        await userApi.requestPhoneVerification(phone)
      }
      setCode("")
      setVerifyKind(kind)
      toast.success(kind === "email" ? "Code envoyé par e-mail" : "Code envoyé par SMS")
    } catch {
      toast.error("Envoi du code impossible")
    } finally {
      setBusy(false)
    }
  }

  async function confirmVerification() {
    if (code.trim().length < 4) {
      toast.error("Saisissez le code reçu")
      return
    }
    setBusy(true)
    try {
      const updated =
        verifyKind === "email" ? await userApi.verifyEmail(code) : await userApi.verifyPhone(code)
      updateUser(updated)
      toast.success(verifyKind === "email" ? "E-mail vérifié" : "Téléphone vérifié")
      setVerifyKind(null)
      setCode("")
    } catch {
      toast.error("Code incorrect")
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

  async function saveSocials() {
    setBusy(true)
    try {
      const updated = await userApi.updateSocials({
        website: socialWebsite || undefined,
        linkedin: socialLinkedin || undefined,
        twitter: socialTwitter || undefined,
        github: socialGithub || undefined,
      })
      updateUser(updated)
      toast.success("Réseaux mis à jour")
    } catch {
      toast.error("Mise à jour impossible")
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
      <PageHeader title="Profil & paramètres" description="Consultez et paramétrez votre profil, votre sécurité et vos préférences." />

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><UserRound className="size-4" /> Profil</TabsTrigger>
          <TabsTrigger value="social"><Link2 className="size-4" /> Réseaux</TabsTrigger>
          <TabsTrigger value="security"><KeyRound className="size-4" /> Sécurité</TabsTrigger>
          <TabsTrigger value="preferences"><Languages className="size-4" /> Langue</TabsTrigger>
          <TabsTrigger value="account"><Trash2 className="size-4" /> Compte</TabsTrigger>
        </TabsList>

        {/* Consulter & paramétrer profil */}
        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Informations personnelles</CardTitle>
              <CardDescription>Consultez et modifiez vos informations de profil.</CardDescription>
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
                  <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={onAvatarChange} />
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">Apprenant</p>
                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => avatarInputRef.current?.click()}>
                      <Camera className="size-4" /> Changer la photo
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">Nom complet</Label>
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email" className="flex items-center gap-2">
                    Adresse e-mail
                    {user.emailVerified ? (
                      <Badge variant="secondary" className="gap-1"><BadgeCheck className="size-3" /> Vérifié</Badge>
                    ) : (
                      <Badge variant="outline">Non vérifié</Badge>
                    )}
                  </Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    Téléphone
                    {user.phoneVerified ? (
                      <Badge variant="secondary" className="gap-1"><BadgeCheck className="size-3" /> Vérifié</Badge>
                    ) : (
                      <Badge variant="outline">Non vérifié</Badge>
                    )}
                  </Label>
                  <Input id="phone" type="tel" placeholder="+212 6 00 00 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bio">Biographie</Label>
                  <Textarea id="bio" rows={4} placeholder="Parlez un peu de vous..." value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} Enregistrer
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Réseaux sociaux */}
        <TabsContent value="social" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Réseaux sociaux</CardTitle>
              <CardDescription>Ajoutez vos liens professionnels pour les partager sur votre profil.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => { e.preventDefault(); saveSocials() }} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="website">Site web</Label>
                  <Input id="website" type="url" placeholder="https://votresite.com" value={socialWebsite} onChange={(e) => setSocialWebsite(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="linkedin">LinkedIn</Label>
                  <Input id="linkedin" type="url" placeholder="https://linkedin.com/in/votreprofil" value={socialLinkedin} onChange={(e) => setSocialLinkedin(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="twitter">Twitter / X</Label>
                  <Input id="twitter" type="url" placeholder="https://twitter.com/votrecompte" value={socialTwitter} onChange={(e) => setSocialTwitter(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="github">GitHub</Label>
                  <Input id="github" type="url" placeholder="https://github.com/votrecompte" value={socialGithub} onChange={(e) => setSocialGithub(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} Enregistrer
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sécurité : mot de passe + vérifications */}
        <TabsContent value="security" className="mt-4 flex flex-col gap-6">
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary" /> Vérifications</CardTitle>
              <CardDescription>Sécurisez votre compte en vérifiant votre e-mail et votre téléphone.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Mail className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">Adresse e-mail</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
                {user.emailVerified ? (
                  <Badge variant="secondary" className="shrink-0 gap-1"><BadgeCheck className="size-3" /> Vérifié</Badge>
                ) : (
                  <Button size="sm" variant="outline" className="shrink-0" disabled={busy} onClick={() => startVerification("email")}>
                    Vérifier
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Phone className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">Téléphone</p>
                    <p className="truncate text-xs text-muted-foreground">{phone || "Aucun numéro renseigné"}</p>
                  </div>
                </div>
                {user.phoneVerified ? (
                  <Badge variant="secondary" className="shrink-0 gap-1"><BadgeCheck className="size-3" /> Vérifié</Badge>
                ) : (
                  <Button size="sm" variant="outline" className="shrink-0" disabled={busy} onClick={() => startVerification("phone")}>
                    Vérifier
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gérer langue : consulter & changer */}
        <TabsContent value="preferences" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Langue de l&apos;interface</CardTitle>
              <CardDescription>Consultez et changez la langue d&apos;affichage de la plateforme.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground">
                Langue actuelle :{" "}
                <span className="font-medium text-foreground">
                  {LANGUAGES.find((l) => l.value === (user.language ?? "fr"))?.label}
                </span>
              </p>
              <div className="flex flex-col gap-2 sm:max-w-xs">
                <Label htmlFor="language" className="flex items-center gap-2"><Globe className="size-4" /> Choisir une langue</Label>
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

        {/* Supprimer compte */}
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
                      Votre compte, vos inscriptions et votre progression seront supprimés définitivement. Cette action ne peut pas être annulée.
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

      {/* Dialogue de saisie du code de vérification (email / téléphone) */}
      <Dialog open={!!verifyKind} onOpenChange={(v) => !v && setVerifyKind(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {verifyKind === "email" ? <Mail className="size-5 text-primary" /> : <Smartphone className="size-5 text-primary" />}
              {verifyKind === "email" ? "Vérifier l'e-mail" : "Vérifier le téléphone"}
            </DialogTitle>
            <DialogDescription>
              {verifyKind === "email"
                ? `Saisissez le code à 6 chiffres envoyé à ${user.email}.`
                : `Saisissez le code à 6 chiffres envoyé par SMS au ${phone}.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="verify-code">Code de vérification</Label>
            <Input
              id="verify-code"
              inputMode="numeric"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button
              type="button"
              className="self-start text-xs text-primary hover:underline"
              onClick={() => verifyKind && startVerification(verifyKind)}
              disabled={busy}
            >
              Renvoyer le code
            </button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerifyKind(null)}>Annuler</Button>
            <Button onClick={confirmVerification} disabled={busy}>
              {busy && <Spinner className="size-4" />} Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
