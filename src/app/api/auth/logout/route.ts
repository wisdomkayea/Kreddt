import { withAuthErrorHandling, ok } from "@/lib/api-response";
import { createClient } from "@/lib/server";

export const POST = withAuthErrorHandling(async () => {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
  return ok({ loggedOut: true });
});
