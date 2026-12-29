import { AuthScreen } from "@/features/auth/AuthScreen";

export const metadata = { title: "Create account" };

export default function SignupPage() {
  return <AuthScreen mode="signup" />;
}
