import { useSyncExternalStore } from 'react'

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>
}

let installPrompt: InstallPrompt | undefined
const listeners = new Set<() => void>()

function update(prompt?: InstallPrompt) {
  installPrompt = prompt
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useInstallAvailable() {
  return useSyncExternalStore(subscribe, () => Boolean(installPrompt))
}

export async function installAtlas() {
  const prompt = installPrompt
  if (!prompt) return
  update()
  await prompt.prompt()
}

export function startPwa() {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    update(event as InstallPrompt)
  })
  window.addEventListener('appinstalled', () => update())
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(error => {
      console.warn('Frontier Atlas service worker:', error)
    })
  }
}
