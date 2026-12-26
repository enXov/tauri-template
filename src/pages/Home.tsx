import { invoke } from "@tauri-apps/api/core"
import { createSignal } from "solid-js"
import { AppIcon } from "~/components"
import { useI18n } from "~/i18n"

/**
 * Home page — starter example demonstrating Tauri command invocation
 * and i18n translations. Replace this with your own content.
 */
export default function Home() {
  const { t } = useI18n()
  const [greetMsg, setGreetMsg] = createSignal("")
  const [name, setName] = createSignal("")

  async function greet() {
    setGreetMsg(await invoke("greet", { name: name() }))
  }

  return (
    <div class="flex-col-center flex-1 gap-6 p-8">
      <AppIcon size={64} class="shadow-sm" />
      <h1 class="text-center text-4xl font-bold tracking-tight">{t("home.title")}</h1>
      <p class="text-center text-lg text-muted-foreground">{t("home.subtitle")}</p>

      <form
        class="flex flex-wrap justify-center gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          greet().catch((err: unknown) => {
            console.error("Failed to invoke greet:", err)
          })
        }}
      >
        <input
          id="greet-input"
          aria-label={t("home.greetPlaceholder")}
          value={name()}
          class="rounded-lg border border-input bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
          onInput={(e) => setName(e.currentTarget.value)}
          placeholder={t("home.greetPlaceholder")}
        />
        <button
          type="submit"
          class="cursor-pointer rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 active:bg-primary/80"
        >
          {t("home.greetButton")}
        </button>
      </form>

      {greetMsg() && <p class="rounded-lg bg-primary/10 px-4 py-2 text-primary">{greetMsg()}</p>}
    </div>
  )
}
