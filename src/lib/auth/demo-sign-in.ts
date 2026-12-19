import { signInWithCustomToken } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { demoSignIn, type DemoPersona } from "@/lib/api/demo";
import { safeNextPath } from "./safe-next";

export function demoDestination(
  persona: DemoPersona,
  next?: string | null
): string {
  const fallback = persona === "owner" ? "/owner/listings" : "/rooms";
  return safeNextPath(next, fallback);
}

export async function signInAsDemo(
  persona: DemoPersona,
  next?: string | null
): Promise<{ persona: DemoPersona; destination: string }> {
  const result = await demoSignIn(persona);
  const auth = getFirebaseAuth();
  const userCredential = await signInWithCustomToken(auth, result.customToken);
  await userCredential.user.getIdToken(true);
  const destination = demoDestination(result.persona, next);
  return { persona: result.persona, destination };
}
