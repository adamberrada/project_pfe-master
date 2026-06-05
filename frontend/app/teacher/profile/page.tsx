"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { Activity, Camera, Globe, KeyRound, Languages, Link2, Trash2, UserRound } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import { userApi, activityApi, type SocialLinks } from "@/lib/api"
import { ActivityHeatmap } from "@/components/activity-views"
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
import "@/lib/i18n"

const LANGUAGES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
]

export default function TeacherProfilePage() {
  const { user, updateUser, logout } = useAuth()
  const { t } = useTranslation()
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

  // Activity data
  const [courseHeatmap, setCourseHeatmap] = useState<Awaited<ReturnType<typeof activityApi.teacherHeatmap>> | undefined>(undefined)
  const [quizHeatmap, setQuizHeatmap] = useState<Awaited<ReturnType<typeof activityApi.teacherQuizHeatmap>> | undefined>(undefined)
  const [activityLoading, setActivityLoading] = useState(true)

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

  useEffect(() => {
    async function load() {
      try {
        const [course, quiz] = await Promise.allSettled([
          activityApi.teacherHeatmap(),
          activityApi.teacherQuizHeatmap(),
        ])
        if (course.status === "fulfilled") setCourseHeatmap(course.value)
        if (quiz.status === "fulfilled") setQuizHeatmap(quiz.value)
      } finally {
        setActivityLoading(false)
      }
    }
    if (user) load()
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
      toast.error(t("profile.avatarError"))
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("profile.avatarSizeError"))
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
      toast.success(t("profile.profileSaved"))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("profile.profileSaveError")
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error(t("profile.passwordTooShort"))
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("profile.passwordMismatch"))
      return
    }
    setBusy(true)
    try {
      await userApi.changePassword({ currentPassword, newPassword })
      toast.success(t("profile.passwordChanged"))
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch {
      toast.error(t("profile.passwordChangeError"))
    } finally {
      setBusy(false)
    }
  }

  async function saveLanguage() {
    setBusy(true)
    try {
      const updated = await userApi.setLanguage(language)
      updateUser(updated)
      toast.success(t("profile.languageSaved"))
    } catch {
      toast.error(t("profile.socialError"))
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
      toast.success(t("profile.socialSavedTeacher"))
    } catch {
      toast.error(t("profile.socialError"))
    } finally {
      setBusy(false)
    }
  }

  async function deleteAccount() {
    setBusy(true)
    try {
      await userApi.deleteAccount()
      toast.success(t("profile.accountDeleted"))
      await logout()
      router.replace("/login")
    } catch {
      toast.error(t("profile.accountDeleteError"))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("profile.titleTeacher")} description={t("profile.descriptionTeacher")} />

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><UserRound className="size-4" /> {t("profile.profileTab")}</TabsTrigger>
          <TabsTrigger value="security"><KeyRound className="size-4" /> {t("profile.securityTab")}</TabsTrigger>
          <TabsTrigger value="preferences"><Languages className="size-4" /> {t("profile.preferencesTab")}</TabsTrigger>
          <TabsTrigger value="socials"><Link2 className="size-4" /> {t("profile.socialTab")}</TabsTrigger>
          <TabsTrigger value="account"><Trash2 className="size-4" /> {t("profile.accountTab")}</TabsTrigger>
          <TabsTrigger value="activity"><Activity className="size-4" /> {t("profile.activityTab")}</TabsTrigger>
        </TabsList>

        {/* Profil */}
        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("profile.personalInfo")}</CardTitle>
              <CardDescription>{t("profile.personalInfoDescTeacher")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="group relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={t("profile.changePhotoAria")}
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
                    <p className="text-sm text-muted-foreground">{t("shell.teacher")}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Camera className="size-4" /> {t("profile.changePhoto")}
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">{t("profile.fullName")}</Label>
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">{t("profile.email")}</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bio">{t("profile.bio")}</Label>
                  <Textarea id="bio" rows={4} placeholder={t("profile.bioPlaceholderTeacher")} value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} {t("common.save")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sécurité */}
        <TabsContent value="security" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("profile.password")}</CardTitle>
              <CardDescription>{t("profile.passwordDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={changePassword} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="current">{t("profile.currentPassword")}</Label>
                  <Input id="current" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="new">{t("profile.newPassword")}</Label>
                  <Input id="new" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="confirm">{t("profile.confirmPassword")}</Label>
                  <Input id="confirm" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} {t("profile.changePassword")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Préférences */}
        <TabsContent value="preferences" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("profile.interfaceLanguage")}</CardTitle>
              <CardDescription>{t("profile.languageDescSimple")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:max-w-xs">
                <Label htmlFor="language" className="flex items-center gap-2"><Globe className="size-4" /> {t("profile.language")}</Label>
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
                {busy && <Spinner className="size-4" />} {t("common.save")}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Réseaux sociaux */}
        <TabsContent value="socials" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("profile.socialLinks")}</CardTitle>
              <CardDescription>{t("profile.socialDescTeacher")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSocials} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="website">{t("profile.website")}</Label>
                  <Input id="website" placeholder="https://..." value={socials.website ?? ""} onChange={(e) => setSocials((s) => ({ ...s, website: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="linkedin">{t("profile.linkedin")}</Label>
                  <Input id="linkedin" placeholder="https://linkedin.com/in/..." value={socials.linkedin ?? ""} onChange={(e) => setSocials((s) => ({ ...s, linkedin: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="twitter">{t("profile.twitter")}</Label>
                  <Input id="twitter" placeholder="https://x.com/..." value={socials.twitter ?? ""} onChange={(e) => setSocials((s) => ({ ...s, twitter: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="github">{t("profile.github")}</Label>
                  <Input id="github" placeholder="https://github.com/..." value={socials.github ?? ""} onChange={(e) => setSocials((s) => ({ ...s, github: e.target.value }))} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} {t("common.save")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compte */}
        <TabsContent value="account" className="mt-4">
          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">{t("profile.deleteAccount")}</CardTitle>
              <CardDescription>{t("profile.deleteAccountDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={busy}>
                    <Trash2 className="size-4" /> {t("profile.deleteMyAccount")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("profile.deleteConfirmTitle")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("profile.deleteConfirmDescTeacher")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={deleteAccount} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      {t("profile.deletePermanent")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
        {/* Activité : heatmap */}
        <TabsContent value="activity" className="mt-4 space-y-6">
          <ActivityHeatmap courseHeatmap={courseHeatmap} quizHeatmap={quizHeatmap} loading={activityLoading} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
