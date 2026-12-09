"use server"

import { signOut } from "@/lib/auth"

// Signs the person out and sends them straight to the login page, with no confirmation page
export async function signOutAction() {
  await signOut({ redirectTo: "/login" })
}
