"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

/** Sign the user out and return them to the login screen. */
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
