import { SignInScreen } from "@/sections/sign-in/sign-in-screen";

export default function Page() {
  return <SignInScreen variant="stack" panel="cards" emailHref="/sign-in/reset-email" />;
}
