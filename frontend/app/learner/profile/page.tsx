"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { Activity, BadgeCheck, Camera, Globe, KeyRound, Languages, Link2, Mail, Phone, ShieldCheck, Smartphone, Trash2, UserRound, Key } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/components/auth-provider"
import { userApi, activityApi } from "@/lib/api"
import { ActivityHeatmap, ScoreHistoryChart, ScoreDistributionChart } from "@/components/activity-views"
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
import "@/lib/i18n"

const LANGUAGES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
]

type VerifyKind = "email" | "phone" | null

export default function LearnerProfilePage() {
  const { user, updateUser, logout } = useAuth()
  const { t } = useTranslation()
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

  // Activity data
  const [courseHeatmap, setCourseHeatmap] = useState<Awaited<ReturnType<typeof activityApi.learnerHeatmap>> | undefined>(undefined)
  const [quizHeatmap, setQuizHeatmap] = useState<Awaited<ReturnType<typeof activityApi.learnerQuizHeatmap>> | undefined>(undefined)
  const [scoreHistory, setScoreHistory] = useState<Awaited<ReturnType<typeof activityApi.scoreHistory>> | undefined>(undefined)
  const [activityLoading, setActivityLoading] = useState(true)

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

  useEffect(() => {
    async function load() {
      try {
        const [course, quiz, scores] = await Promise.allSettled([
          activityApi.learnerHeatmap(),
          activityApi.learnerQuizHeatmap(),
          activityApi.scoreHistory(),
        ])
        if (course.status === "fulfilled") setCourseHeatmap(course.value)
        if (quiz.status === "fulfilled") setQuizHeatmap(quiz.value)
        if (scores.status === "fulfilled") setScoreHistory(scores.value)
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
      const updated = await userApi.updateProfile({ name, email, phone, bio, avatarUrl })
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

  async function startVerification(kind: "email" | "phone") {
    setBusy(true)
    try {
      if (kind === "email") {
        await userApi.requestEmailVerification()
      } else {
        if (!phone) {
          toast.error(t("profile.noPhone"))
          setBusy(false)
          return
        }
        await userApi.requestPhoneVerification(phone)
      }
      setCode("")
      setVerifyKind(kind)
      toast.success(kind === "email" ? t("profile.codeSentEmail") : t("profile.codeSentSms"))
    } catch {
      toast.error(t("profile.codeSentError"))
    } finally {
      setBusy(false)
    }
  }

  async function confirmVerification() {
    if (code.trim().length < 4) {
      toast.error(t("profile.codeInvalid"))
      return
    }
    setBusy(true)
    try {
      const updated =
        verifyKind === "email" ? await userApi.verifyEmail(code) : await userApi.verifyPhone(code)
      updateUser(updated)
      toast.success(verifyKind === "email" ? t("profile.emailVerified") : t("profile.phoneVerified"))
      setVerifyKind(null)
      setCode("")
    } catch {
      toast.error(t("profile.codeIncorrect"))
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
      toast.success(t("profile.socialSaved"))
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
      <PageHeader title={t("profile.title")} description={t("profile.description")} />

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><UserRound className="size-4" /> {t("profile.profileTab")}</TabsTrigger>
          <TabsTrigger value="social"><Link2 className="size-4" /> {t("profile.socialTab")}</TabsTrigger>
          <TabsTrigger value="security"><KeyRound className="size-4" /> {t("profile.securityTab")}</TabsTrigger>
          <TabsTrigger value="preferences"><Languages className="size-4" /> {t("profile.languageTab")}</TabsTrigger>
          <TabsTrigger value="account"><Trash2 className="size-4" /> {t("profile.accountTab")}</TabsTrigger>
          <TabsTrigger value="activity"><Activity className="size-4" /> {t("profile.activityTab")}</TabsTrigger>
        </TabsList>

        {/* Consulter & paramétrer profil */}
        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("profile.personalInfo")}</CardTitle>
              <CardDescription>{t("profile.personalInfoDesc")}</CardDescription>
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
                  <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={onAvatarChange} />
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{t("shell.learner")}</p>
                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => avatarInputRef.current?.click()}>
                      <Camera className="size-4" /> {t("profile.changePhoto")}
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">{t("profile.fullName")}</Label>
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email" className="flex items-center gap-2">
                    {t("profile.email")}
                    {user.emailVerified ? (
                      <Badge variant="secondary" className="gap-1"><BadgeCheck className="size-3" /> {t("profile.verified")}</Badge>
                    ) : (
                      <Badge variant="outline">{t("profile.notVerified")}</Badge>
                    )}
                  </Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    {t("profile.phone")}
                    {user.phoneVerified ? (
                      <Badge variant="secondary" className="gap-1"><BadgeCheck className="size-3" /> {t("profile.verified")}</Badge>
                    ) : (
                      <Badge variant="outline">{t("profile.notVerified")}</Badge>
                    )}
                  </Label>
                  <Input id="phone" type="tel" placeholder={t("profile.phonePlaceholder")} value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bio">{t("profile.bio")}</Label>
                  <Textarea id="bio" rows={4} placeholder={t("profile.bioPlaceholder")} value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} {t("common.save")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Réseaux sociaux */}
        <TabsContent value="social" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{t("profile.socialLinks")}</CardTitle>
              <CardDescription>{t("profile.socialDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => { e.preventDefault(); saveSocials() }} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="website">{t("profile.website")}</Label>
                  <Input id="website" type="url" placeholder={t("profile.websitePlaceholder")} value={socialWebsite} onChange={(e) => setSocialWebsite(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="linkedin">{t("profile.linkedin")}</Label>
                  <Input id="linkedin" type="url" placeholder={t("profile.linkedinPlaceholder")} value={socialLinkedin} onChange={(e) => setSocialLinkedin(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="twitter">{t("profile.twitter")}</Label>
                  <Input id="twitter" type="url" placeholder={t("profile.twitterPlaceholder")} value={socialTwitter} onChange={(e) => setSocialTwitter(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="github">{t("profile.github")}</Label>
                  <Input id="github" type="url" placeholder={t("profile.githubPlaceholder")} value={socialGithub} onChange={(e) => setSocialGithub(e.target.value)} />
                </div>
                <Button type="submit" className="self-start" disabled={busy}>
                  {busy && <Spinner className="size-4" />} {t("common.save")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sécurité : mot de passe + vérifications */}
        <TabsContent value="security" className="mt-4 flex flex-col gap-6">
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary" /> {t("profile.verifications")}</CardTitle>
              <CardDescription>{t("profile.verificationsDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Mail className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t("profile.verifyEmail")}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
                {user.emailVerified ? (
                  <Badge variant="secondary" className="shrink-0 gap-1"><BadgeCheck className="size-3" /> {t("profile.verified")}</Badge>
                ) : (
                  <Button size="sm" variant="outline" className="shrink-0" disabled={busy} onClick={() => startVerification("email")}>
                    {t("profile.verify")}
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Phone className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t("profile.verifyPhone")}</p>
                    <p className="truncate text-xs text-muted-foreground">{phone || t("profile.noPhone")}</p>
                  </div>
                </div>
                {user.phoneVerified ? (
                  <Badge variant="secondary" className="shrink-0 gap-1"><BadgeCheck className="size-3" /> {t("profile.verified")}</Badge>
                ) : (
                  <Button size="sm" variant="outline" className="shrink-0" disabled={busy} onClick={() => startVerification("phone")}>
                    {t("profile.verify")}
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
              <CardTitle>{t("profile.interfaceLanguage")}</CardTitle>
              <CardDescription>{t("profile.languageDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground">
                {t("profile.currentLanguage", { language: LANGUAGES.find((l) => l.value === (user.language ?? "fr"))?.label })}
              </p>
              <div className="flex flex-col gap-2 sm:max-w-xs">
                <Label htmlFor="language" className="flex items-center gap-2"><Globe className="size-4" /> {t("profile.chooseLanguage")}</Label>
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

        {/* Supprimer compte */}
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
                      {t("profile.deleteConfirmDesc")}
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
        {/* Activité : heatmap + progression */}
        <TabsContent value="activity" className="mt-4 space-y-6">
          <ActivityHeatmap courseHeatmap={courseHeatmap} quizHeatmap={quizHeatmap} loading={activityLoading} />
          <ScoreHistoryChart data={scoreHistory} loading={activityLoading} />
          <ScoreDistributionChart data={scoreHistory} loading={activityLoading} />
        </TabsContent>
      </Tabs>

      {/* Dialogue de saisie du code de vérification (email / téléphone) */}
      <Dialog open={!!verifyKind} onOpenChange={(v) => !v && setVerifyKind(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {verifyKind === "email" ? <Mail className="size-5 text-primary" /> : <Smartphone className="size-5 text-primary" />}
              {verifyKind === "email" ? t("profile.verifyEmailTitle") : t("profile.verifyPhoneTitle")}
            </DialogTitle>
            <DialogDescription>
              {verifyKind === "email"
                ? t("profile.verifyEmailDesc", { email: user.email })
                : t("profile.verifyPhoneDesc", { phone })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="verify-code">{t("profile.verificationCode")}</Label>
            <Input
              id="verify-code"
              inputMode="numeric"
              placeholder={t("profile.codePlaceholder")}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button
              type="button"
              className="self-start text-xs text-primary hover:underline"
              onClick={() => verifyKind && startVerification(verifyKind)}
              disabled={busy}
            >
              {t("profile.resendCode")}
            </button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerifyKind(null)}>{t("common.cancel")}</Button>
            <Button onClick={confirmVerification} disabled={busy}>
              {busy && <Spinner className="size-4" />} {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
