import { AuthScreen } from "@/features/auth/AuthScreen";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return <AuthScreen mode="login" />;
}
