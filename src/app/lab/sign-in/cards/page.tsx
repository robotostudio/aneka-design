import { SignInScreen } from "@/sections/sign-in/sign-in-screen";

export default function Page() {
  return <SignInScreen variant="live" panel="cards" emailHref="/sign-in/reset-email" />;
}
