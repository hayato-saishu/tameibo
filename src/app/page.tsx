import { redirect } from 'next/navigation'

export default function RootPage() {
  const now = new Date()
  redirect(`/months/${now.getFullYear()}/${now.getMonth() + 1}`)
}
